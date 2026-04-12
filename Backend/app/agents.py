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


# ─────────────────────────────────────────────────────────────────────────────
# Load schema.md — single source of truth for all agent prompts
# File lives at:  Backend/Database/schema.md
# ─────────────────────────────────────────────────────────────────────────────
def _load_schema_md() -> str:
    app_dir      = os.path.dirname(os.path.abspath(__file__))   # .../Backend/app/
    backend_dir  = os.path.dirname(app_dir)                     # .../Backend/
    schema_path  = os.path.join(backend_dir, "Database", "schema.md")
    if not os.path.exists(schema_path):
        raise FileNotFoundError(
            f"schema.md not found at: {schema_path}\n"
            "Place schema.md inside Backend/Database/"
        )
    with open(schema_path, "r", encoding="utf-8") as f:
        content = f.read()
    print(f"[agents] Loaded schema.md from: {schema_path}")
    return content

SCHEMA_MD = _load_schema_md()


# ─────────────────────────────────────────────────────────────────────────────
# METRIC DEFINITIONS
# Injected into Agent 2 and Agent 4 so both use identical canonical formulas.
# ─────────────────────────────────────────────────────────────────────────────
METRIC_DEFINITIONS = """
=== CANONICAL METRIC DEFINITIONS ===

Metric Name                | Formula (SQLite)
---------------------------|------------------------------------------------------------------
Revenue                    | SUM(amount) WHERE category = 'Salary'
Total Spend                | SUM(amount) WHERE category != 'Salary'
Entertainment Spend        | SUM(amount) WHERE category = 'Entertainment'
Travel Spend               | SUM(amount) WHERE category = 'Travel'
Grocery Spend              | SUM(amount) WHERE category = 'Groceries'
Anomalous Transactions     | COUNT(*) WHERE category='Entertainment' AND amount>8000
                           |   AND strftime('%H',datetime)='03'
Active Accounts            | COUNT(account_id) WHERE status = 'Active'
Risky Accounts             | COUNT(account_id) WHERE status IN ('Frozen','Under Review')
Multi-Account Customers    | COUNT(DISTINCT customer_id) holding both Savings AND Credit Card
Negative Sentiment Tickets | COUNT(ticket_id) WHERE sentiment = 'Negative'
Avg Resolution Time        | AVG(resolution_time)  — unit: HOURS
Platinum Customer Count    | COUNT(customer_id) WHERE segment = 'Platinum'
North Retired Ratio        | COUNT(*) WHERE region='North' AND job_type='Retired'
                           |   divided by COUNT(*) WHERE region='North'
"""

# Keep these exports so main.py import doesn't break
SCHEMA_RULES = SCHEMA_MD


class AgentManager:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model  = "llama-3.1-8b-instant"

    # ──────────────────────────────────────────────────────────────────────────
    # Agent 1 — Table Selector
    # ──────────────────────────────────────────────────────────────────────────
    def select_tables(self, user_query: str, schema: str) -> str:
        prompt = f"""
You are a database domain expert for a retail-banking analytics system.
Your ONLY job is to return the table names needed to answer the question.

{SCHEMA_MD}

Live schema context (column types from the database):
{schema}

Table-selection rules — follow these exactly:
1. If the question involves transactions AND customers, you MUST include 'accounts'
   as well — there is no direct link between customers and transactions.
2. If the question mentions tickets, complaints, sentiment, resolution time,
   or issue types, include 'support_tickets'.
3. If the question involves ticket details AND account details (balance, status,
   type), include both 'support_tickets' AND 'accounts'.
4. NEVER include 'data_dictionary' — it is a metadata reference, not a query table.
5. When in doubt, include the extra table. A wider list is safer than a missing one.

Question: {user_query}

Return ONLY a comma-separated list of table names (e.g. customers, accounts, transactions).
No explanation. No punctuation other than commas.
        """.strip()

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"[TableSelector] Error: {e}")
            return ""

    # ──────────────────────────────────────────────────────────────────────────
    # Agent 2 — SQL Generator  (history-aware)
    # ──────────────────────────────────────────────────────────────────────────
    def generate_sql(
        self,
        user_query: str,
        schema: str,
        relevant_tables: str,
        conversation_history: list[dict] | None = None,
    ) -> str:
        system_prompt = f"""
You are a SQL expert for a retail-banking SQLite database.
Generate ONE raw SQLite SELECT query. No markdown fences. No explanation. No comments.

Relevant tables for this query: {relevant_tables}

{SCHEMA_MD}

{METRIC_DEFINITIONS}

Live schema context (column types):
{schema}

Query-writing rules:
1. Return ONLY the raw SQL — no ```sql``` fences, no prose before or after.
2. Use standard SQLite syntax only (see SQLite-specific rules above).
3. Give every aggregated or calculated column a descriptive alias.
   Example: SUM(amount) AS total_spend_inr,  AVG(resolution_time) AS avg_resolution_hours
4. LIMIT 500 rows unless the question asks for a total count or aggregate of all rows.
5. Never use SELECT * — name the columns explicitly.
6. Never query or JOIN data_dictionary.
7. For customer-level transaction queries, always chain through accounts:
     customers c
     JOIN accounts a     ON c.customer_id = a.customer_id
     JOIN transactions t ON a.account_id  = t.account_id
8. For support_tickets to accounts, always use LEFT JOIN (account_id is nullable):
     support_tickets st
     LEFT JOIN accounts a ON st.account_id = a.account_id
9. For customers to accounts, use LEFT JOIN (not all customers have accounts):
     customers c
     LEFT JOIN accounts a ON c.customer_id = a.customer_id
10. When filtering by hour: strftime('%H', datetime) = '03'  (zero-padded string)
11. When filtering by month: strftime('%m', date) = '12'
12. resolution_time is in HOURS — always alias it to show units (e.g. avg_resolution_hours).
13. If the question references a previous query (e.g. "same but for X", "now filter that",
    "compare with last result"), use the conversation history to resolve what was asked before.
If the current query is standalone and does not explicitly refer to past queries,
IGNORE conversation history completely.
=== FEW-SHOT EXAMPLES ===

Q: What is the total spend per region?
SQL:
SELECT c.region,
       SUM(t.amount) AS total_spend_inr
FROM customers c
JOIN accounts a     ON c.customer_id = a.customer_id
JOIN transactions t ON a.account_id  = t.account_id
WHERE t.category != 'Salary'
GROUP BY c.region
ORDER BY total_spend_inr DESC;

Q: Which customers with frozen accounts raised negative sentiment tickets?
SQL:
SELECT c.customer_id,
       c.name,
       c.segment,
       a.status            AS account_status,
       st.issue_type,
       st.sentiment,
       st.resolution_time  AS resolution_hours
FROM customers c
JOIN accounts a         ON c.customer_id = a.customer_id
JOIN support_tickets st ON c.customer_id = st.customer_id
WHERE a.status     = 'Frozen'
  AND st.sentiment = 'Negative'
ORDER BY st.resolution_time DESC
LIMIT 500;

Q: What is the average resolution time in hours by issue type?
SQL:
SELECT issue_type,
       ROUND(AVG(resolution_time), 2) AS avg_resolution_hours,
       COUNT(ticket_id)               AS total_tickets
FROM support_tickets
GROUP BY issue_type
ORDER BY avg_resolution_hours DESC;

Q: Show all anomalous nighttime entertainment transactions.
SQL:
SELECT t.transaction_id,
       t.account_id,
       t.datetime,
       t.amount            AS amount_inr,
       t.merchant,
       c.customer_id,
       c.name,
       c.segment
FROM transactions t
JOIN accounts a     ON t.account_id  = a.account_id
JOIN customers c    ON a.customer_id = c.customer_id
WHERE t.category = 'Entertainment'
  AND t.amount   > 8000
  AND strftime('%H', t.datetime) = '03'
ORDER BY t.amount DESC;

=== END EXAMPLES ===

Now generate SQL for:
{user_query}
        """.strip()

        # Build messages: system → past conversation → current query
        messages = [{"role": "system", "content": system_prompt}]
        if conversation_history:
            messages.extend(conversation_history)
        messages.append({"role": "user", "content": user_query})

        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=0,
        )
        sql = response.choices[0].message.content.strip()
        sql = re.sub(r"^```(?:sql)?", "", sql, flags=re.IGNORECASE).strip()
        sql = re.sub(r"```$",         "", sql).strip()
        return sql

    # ──────────────────────────────────────────────────────────────────────────
    # Agent 3 — Execution Engine
    # ──────────────────────────────────────────────────────────────────────────
    def execute_sql(
        self, sql: str, conn: sqlite3.Connection
    ) -> tuple[list[dict], list[str]]:
        try:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute(sql)
            rows    = cursor.fetchall()
            columns = [desc[0] for desc in cursor.description or []]
            return [dict(r) for r in rows], columns
        except Exception as exc:
            raise RuntimeError(
                f"SQL execution failed.\n\nQuery:\n{sql}\n\nError: {exc}\n"
                f"{traceback.format_exc()}"
            ) from exc

    # ──────────────────────────────────────────────────────────────────────────
    # Agent 4 — Insight Generator  (history-aware)
    # ──────────────────────────────────────────────────────────────────────────
    def generate_insights(
        self,
        query: str,
        data: list[dict[str, Any]],
        conversation_history: list[dict] | None = None,
    ) -> dict:
        total_rows   = len(data)
        preview_rows = data[:20]

        data_prompt = f"""
You are a data analyst presenting banking insights to a non-technical manager.
Use plain English. Be specific. Lead with the direct answer. Avoid jargon.

Original question: {query}

Query returned {total_rows} row(s). Showing up to 20 rows:
{json.dumps(preview_rows, indent=2)}

{METRIC_DEFINITIONS}

Dataset caveats — check each one and add to 'caveats' ONLY if it applies to this result:
1. DECEMBER UPLIFT: Travel and Groceries amounts in December are approx 30% inflated.
   Include if results cover December figures for Travel or Groceries.
2. ANOMALOUS TRANSACTIONS: 15 Entertainment transactions over 8000 INR at 03:00 are
   injected test anomalies, not real customer behaviour.
   Include if anomalous transactions appear in the results.
3. TECH/WEST SALARY DROP: Salary frequency for Tech workers in West region is reduced
   approx 15% in the last 2 months — intentionally injected pattern.
   Include if result covers Tech/West income trends.
4. NORTH/RETIRED BIAS: North region has approx 10% more Retired customers intentionally.
   Include if result compares job_type or demographics across regions.
5. RESOLUTION TIME UNIT: resolution_time is in HOURS (range 1-120). Always say "X hours".
   Include if resolution_time appears in results.
6. NEGATIVE SENTIMENT LINK: All Negative sentiment tickets are linked to Frozen or
   Under Review accounts by design.
   Include if sentiment data appears in results.
7. BALANCE TYPE: accounts.balance is a running net balance in INR, not a deposit total.
   Include if balance figures appear in results.
8. If conversation history is provided, reference prior results where relevant
   (e.g. comparisons, trends across queries, changes since last result).

Chart-selection rules:
- "bar"  → comparing discrete categories, regions, segments, or issue types
- "line" → trends over time (monthly, weekly, daily)
- "pie"  → proportions summing to a whole with 6 or fewer slices
- "none" → single number, plain text answer, or more than 10s unordered groups
- "none" → If the data has only 1 row (Total sums, averages) or more than 10 rows.
- "bar"  → If the data has between 2 and 10 discrete categories.



Return valid JSON ONLY. No text outside the JSON block:
{{
    "summary"    : "One sentence directly answering the question with the key number or finding.",
    "insights"   : [
        "Specific finding 1 with a number or percentage where possible",
        "Specific finding 2 with a number or percentage where possible",
        "Specific finding 3 — cross-table or trend observation if applicable"
    ],
    "chartType"  : "bar | line | pie | none",
    "chartConfig": {{"xAxis": "exact_column_name", "yAxis": "exact_column_name"}},
    "confidence" : "high | medium | low",
    "caveats"    : ["Only include caveats that actually apply to this specific result"]
}}
        """.strip()

        system_prompt = """
You are a senior data analyst. Analyze the data and return structured JSON insights.
If conversation history is provided, reference prior results where relevant
(e.g. comparisons, trends across queries).
Always return valid JSON only.
        """.strip()

        messages = [{"role": "system", "content": system_prompt}]
        if conversation_history:
            messages.extend(conversation_history)
        messages.append({"role": "user", "content": data_prompt})

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                response_format={"type": "json_object"},
                temperature=0.1,
            )
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            print(f"[InsightGenerator] Error: {e}")
            return {
                "summary"    : "Data retrieved successfully.",
                "insights"   : ["Check the raw data table below."],
                "chartType"  : "none",
                "chartConfig": {},
                "confidence" : "low",
                "caveats"    : [],
            }