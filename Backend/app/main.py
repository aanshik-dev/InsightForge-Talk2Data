import os
import sqlite3
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from .agents import AgentManager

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


def init_database():
    # we just need to look into the 'Database' folder directly.
    dataset_path = os.path.join(os.getcwd(), "Database")
    
    # Debug print to see exactly where it's looking
    print(f"🔍 Searching for CSVs in: {dataset_path}")

    if not os.path.exists(dataset_path):
        print(f"❌ ERROR: Dataset path not found at {dataset_path}")
        return "Schema not loaded."

    schema_context = "BUSINESS METRICS & DATA DICTIONARY:\n"

    # Load all CSVs into SQLite
    for file in os.listdir(dataset_path):
        if file.endswith(".csv"):
            table_name = os.path.splitext(file)[0].lower()
<<<<<<< HEAD
            file_path = os.path.join(dataset_path, file)
            try:
                df = pd.read_csv(file_path)
                df.to_sql(table_name, conn, if_exists="replace", index=False)
                print(f"✅ Loaded table: {table_name}")
                
                if table_name == "data_dictionary":
                    schema_context += df.to_string(index=False) + "\n"
            except Exception as e:
                print(f"⚠️ Failed to load {file}: {e}")

    # Build Table Schema string
=======
            df = pd.read_csv(os.path.join(dataset_path, file))
            df.to_sql(table_name, conn, if_exists="replace", index=False)

            # Special handling for data dictionary to help the LLM
            if table_name == "data_dictionary":
                schema_context += df.to_string(index=False) + "\n"

    # Build schema string from all tables except data_dictionary
>>>>>>> fc5a8ea77b344b1fd8accf5cda00aa06510cfdc8
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name != 'data_dictionary';")
    tables = [row[0] for row in cursor.fetchall()]

    table_info = "\nDATABASE SCHEMA:\n"
    for table in tables:
        cursor.execute(f"PRAGMA table_info({table})")
        cols = [f"{col[1]} ({col[2]})" for col in cursor.fetchall()]
        table_info += f"- {table}: {', '.join(cols)}\n"

    return schema_context + table_info


# Initialize global schema context
GLOBAL_SCHEMA = init_database()


class QueryRequest(BaseModel):
    query: str


@app.post("/api/analyze")
async def analyze(request: QueryRequest):
    try:
        # Agent 1 — Table Selector: find relevant tables for this query
        relevant_tables = agent_manager.select_tables(request.query, GLOBAL_SCHEMA)

        # Agent 2 — SQL Generator: generate SQL using relevant tables + full schema
        sql_query = agent_manager.generate_sql(request.query, GLOBAL_SCHEMA, relevant_tables)

        # Agent 3 — Execution Agent: run SQL against the in-memory DB
        data, columns = agent_manager.execute_sql(sql_query, conn)

        # Agent 4 — Insight Generator: analyze results and return structured insights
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