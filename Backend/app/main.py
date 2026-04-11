import os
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

# Shared in-memory database
conn = sqlite3.connect(":memory:", check_same_thread=False)
agent_manager = AgentManager()


def init_database() -> str:
    """
    Loads all CSVs from the Database/ folder into the shared in-memory SQLite
    connection, then returns the canonical schema string sourced directly from
    agents.py (SCHEMA_RULES + METRIC_DEFINITIONS).

    The old approach built a schema string from PRAGMA table_info, which gave
    agents only raw column types and missed all business logic, enum values,
    join rules, and injected patterns defined in agents.py. Using the constants
    from agents.py ensures every agent receives exactly the same schema context.
    """
    dataset_path = os.path.join(os.getcwd(), "Database")

    print(f"🔍 Searching for CSVs in: {dataset_path}")

    if not os.path.exists(dataset_path):
        print(f"❌ ERROR: Dataset path not found at {dataset_path}")
        return SCHEMA_RULES + "\n" + METRIC_DEFINITIONS

    # Load every CSV into SQLite — table name = filename (lowercase, no extension)
    for file in sorted(os.listdir(dataset_path)):
        if file.endswith(".csv"):
            table_name = os.path.splitext(file)[0].lower()
            file_path  = os.path.join(dataset_path, file)
            df = pd.read_csv(file_path)
            df.to_sql(table_name, conn, if_exists="replace", index=False)
            print(f"  ✅ Loaded {file} → table '{table_name}' ({len(df):,} rows)")

    # Confirm which tables are now in SQLite (for the startup log only)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
    loaded = [row[0] for row in cursor.fetchall()]
    print(f"  📋 Tables in SQLite: {loaded}")

    # Return the single source-of-truth schema used by all agents
    return SCHEMA_RULES + "\n" + METRIC_DEFINITIONS


# Single source-of-truth schema — imported from agents.py, not rebuilt here
GLOBAL_SCHEMA = init_database()


class QueryRequest(BaseModel):
    query: str


@app.post("/api/analyze")
async def analyze(request: QueryRequest):
    try:
        # Agent 1 — Table Selector: identify relevant tables for this query
        relevant_tables = agent_manager.select_tables(request.query, GLOBAL_SCHEMA)

        # Agent 2 — SQL Generator: produce a valid SQLite query
        sql_query = agent_manager.generate_sql(request.query, GLOBAL_SCHEMA, relevant_tables)

        # Agent 3 — Execution Engine: run the query against the in-memory DB
        data, columns = agent_manager.execute_sql(sql_query, conn)

        # Agent 4 — Insight Generator: turn raw rows into structured insights
        insights = agent_manager.generate_insights(request.query, data)

        return {
            "data"           : data,
            "columns"        : columns,
            "sql"            : sql_query,
            "relevant_tables": relevant_tables,
            "insights"       : insights,
        }
    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=400, detail=str(e))