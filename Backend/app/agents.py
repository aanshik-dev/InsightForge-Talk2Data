"""
agents.py — Talk-to-Data System
LLM backend : Groq free tier  →  https://console.groq.com/
Model       : llama-3.3-70b-versatile

Install:
    pip install groq

Set your key:
    export GROQ_API_KEY="gsk_..."
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
import traceback
from typing import Any

from groq import Groq


class AgentManager:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model  = "llama-3.3-70b-versatile"

    # ------------------------------------------------------------------
    # Agent 1 — Table Selector
    # ------------------------------------------------------------------
    def select_tables(self, user_query: str, schema: str) -> str:
        """
        Reads the full schema string and returns only the relevant
        table names as a comma-separated string.
        """
        prompt = f"""
        You are a database expert. Given the schema below, identify which tables
        are needed to answer the user's question.

        Schema:
        {schema}

        Return ONLY a comma-separated list of table names. No explanation.
        Question: {user_query}
        """
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"Table Selector Agent Error: {e}")
            return ""

    # ------------------------------------------------------------------
    # Agent 2 — SQL Generator
    # ------------------------------------------------------------------
    def generate_sql(self, user_query: str, schema: str, relevant_tables: str) -> str:
        """
        Receives the focused schema (filtered by Agent 1) and generates SQL.
        """
        prompt = f"""
        You are a SQL Expert. Generate a SQLite query.

        Relevant tables for this query: {relevant_tables}

        Schema:
        {schema}

        Rules:
        1. Return ONLY the raw SQL query. No markdown, no explanation.
        2. Use standard SQLite syntax.
        3. Add readable column aliases.
        4. LIMIT to 500 rows unless the question requires all rows.

        Query: {user_query}
        """
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
        )
        sql = response.choices[0].message.content.strip()
        sql = re.sub(r"^```(?:sql)?", "", sql, flags=re.IGNORECASE).strip()
        sql = re.sub(r"```$", "", sql).strip()
        return sql

    # ------------------------------------------------------------------
    # Agent 3 — Execution Agent
    # ------------------------------------------------------------------
    def execute_sql(self, sql: str, conn: sqlite3.Connection) -> tuple[list[dict], list[str]]:
        """
        Executes the SQL query against the in-memory SQLite connection.
        Returns (rows as list of dicts, column names).
        """
        try:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute(sql)
            rows    = cursor.fetchall()
            columns = [desc[0] for desc in cursor.description or []]
            return [dict(r) for r in rows], columns
        except Exception as exc:
            raise RuntimeError(
                f"SQL execution failed:\n{sql}\n\nError: {exc}\n"
                f"{traceback.format_exc()}"
            ) from exc

    # ------------------------------------------------------------------
    # Agent 4 — Insight Generator
    # ------------------------------------------------------------------
    def generate_insights(self, query: str, data: list[dict[str, Any]]) -> dict:
        prompt = f"""
        Analyze this data for: {query}
        Data: {json.dumps(data[:10])}

        Return JSON ONLY:
        {{
            "summary": "string",
            "insights": ["insight1", "insight2"],
            "chartType": "bar" | "line" | "pie" | "none",
            "chartConfig": {{ "xAxis": "col_name", "yAxis": "col_name" }}
        }}
        """
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.1,
            )
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            print(f"Insight Agent Error: {e}")
            return {
                "summary"  : "Data retrieved successfully.",
                "insights" : ["Check the raw data table below."],
                "chartType": "none",
            }