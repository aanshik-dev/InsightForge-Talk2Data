"""
main.py — Talk-to-Data System
"""

import os
import uuid
import sqlite3
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from .agents import AgentManager, SCHEMA_RULES, METRIC_DEFINITIONS

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

conn          = sqlite3.connect(":memory:", check_same_thread=False)
agent_manager = AgentManager()
session_store: dict[str, list[dict]] = {}
_MAX_HISTORY_TURNS = 3


def init_database() -> str:
    """
    Loads all CSVs from Backend/Database/ into the shared in-memory SQLite
    connection. Uses __file__ so the path works regardless of where uvicorn
    is launched from. Returns the canonical schema string from agents.py.
    """
    app_dir      = os.path.dirname(os.path.abspath(__file__))   # .../Backend/app/
    backend_dir  = os.path.dirname(app_dir)                     # .../Backend/
    dataset_path = os.path.join(backend_dir, "Database")

    print(f"🔍 Searching for CSVs in: {dataset_path}")

    if not os.path.exists(dataset_path):
        print(f"❌ ERROR: Dataset path not found at {dataset_path}")
        return SCHEMA_RULES + "\n" + METRIC_DEFINITIONS

    for file in sorted(os.listdir(dataset_path)):
        if file.endswith(".csv"):
            table_name = os.path.splitext(file)[0].lower()
            file_path  = os.path.join(dataset_path, file)
            df = pd.read_csv(file_path)
            df.to_sql(table_name, conn, if_exists="replace", index=False)
            print(f"  ✅ Loaded {file} → table '{table_name}' ({len(df):,} rows)")

    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
    loaded = [row[0] for row in cursor.fetchall()]
    print(f"  📋 Tables in SQLite: {loaded}")

    return SCHEMA_RULES + "\n" + METRIC_DEFINITIONS


GLOBAL_SCHEMA = init_database()


# ---------------------------------------------------------------------------
# Session helpers
# ---------------------------------------------------------------------------
def get_history(session_id: str) -> list[dict]:
    if session_id not in session_store:
        session_store[session_id] = []
    history  = session_store[session_id]
    max_msgs = _MAX_HISTORY_TURNS * 2
    return history[-max_msgs:] if len(history) > max_msgs else history


def append_turn(session_id: str, user_query: str, sql: str):
    if session_id not in session_store:
        session_store[session_id] = []

    session_store[session_id].append({
        "role": "user",
        "content": user_query
    })

    session_store[session_id].append({
        "role": "assistant",
        "content": f"SQL: {sql}"
    })


def should_use_history(query: str) -> bool:
    keywords = [
        "same", "that", "those", "it", "previous",
        "earlier", "above", "last", "compare", "now"
    ]
    return any(k in query.lower() for k in keywords)



def build_assistant_summary(sql: str, insights: dict) -> str:
    bullets = "\n".join(f"- {i}" for i in insights.get("insights", []))
    return (
        f"SQL executed:\n```sql\n{sql}\n```\n\n"
        f"Result summary: {insights.get('summary', '')}\n"
        f"Key insights:\n{bullets}"
    )


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
class QueryRequest(BaseModel):
    query: str
    session_id: str | None = None


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.post("/api/analyze")
async def analyze(request: QueryRequest):
    try:
        session_id = request.session_id or str(uuid.uuid4())
        history = get_history(session_id) if should_use_history(request.query) else []

        print(f"[analyze] session={session_id}  turn={len(history)//2 + 1}")

        # Agent 1 — Table Selector
        relevant_tables = agent_manager.select_tables(request.query, GLOBAL_SCHEMA)

        # Agent 2 — SQL Generator (history-aware)
        sql_query = agent_manager.generate_sql(
            request.query, GLOBAL_SCHEMA, relevant_tables,
            conversation_history=history,
        )

        # Agent 3 — Execution Engine
        data, columns = agent_manager.execute_sql(sql_query, conn)

        # Agent 4 — Insight Generator (history-aware)
        insights = agent_manager.generate_insights(
            request.query, data,
            conversation_history=None,
        )

        # Persist this turn into session memory
        append_turn(session_id, request.query,
                    build_assistant_summary(sql_query, insights))

        return {
            "session_id"     : session_id,
            "data"           : data,
            "columns"        : columns,
            "sql"            : sql_query,
            "relevant_tables": relevant_tables,
            "insights"       : insights,
            "turn"           : len(session_store[session_id]) // 2,
        }

    except Exception as e:
        print(f"[analyze] Error: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/session/{session_id}")
async def get_session(session_id: str):
    if session_id not in session_store:
        raise HTTPException(status_code=404, detail="Session not found")
    return {
        "session_id": session_id,
        "turns"     : len(session_store[session_id]) // 2,
        "history"   : session_store[session_id],
    }


@app.delete("/api/session/{session_id}")
async def clear_session(session_id: str):
    session_store.pop(session_id, None)
    return {"cleared": session_id}