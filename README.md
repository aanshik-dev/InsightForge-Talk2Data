# InsightForge: Talk to Data

> **Ask questions in plain English. Get verified, explainable answers from your data. No SQL. No dashboards. No waiting.**

---

## The Problem

Data is everywhere. Insight is not.

Business users, analysts, and managers sit on top of rich datasets every day — but they still can't answer their own questions without raising a ticket, waiting for a developer, or wrestling with tools that require SQL knowledge they don't have.

The result: delayed decisions, frustrated teams, and data that quietly collects dust.

The three problems that block self-service data access today are:

| Problem | Reality |
|---|---|
| **Too many steps** | BI tools require filters, date pickers, drill-downs, and exports — none of which map to how humans actually think |
| **No trust in the output** | Numbers appear without explanation. Users don't know which metric definition was used, what was included, or why |
| **Requires technical skill** | SQL, Python, pivot tables — any of these become a barrier the moment a non-technical user hits a wall |

Insight Forge removes all three barriers.

---

## What InsightForge Does

Insight Forge is a **multi-agent, natural language analytics system** built for the NatWest Group "Talk to Data" hackathon challenge.

A user types a question like this:
Compare profits of different months.

Insight Forge responds with:
- A direct plain-English answer with the key number
- Three specific insights drawn from the actual data
- A chart (bar, line, or pie — automatically chosen based on the data shape)
- The exact SQL that was run, so the answer is fully auditable 

//auditable


- Caveats flagging known data quirks (seasonal uplifts, injected anomalies, unit clarifications)
- A confidence level (high / medium / low) so the user knows how much to rely on the result




No dashboards. No filters. No SQL. One text box.

---

## Why This Matters — The "What If It Didn't Exist" Case

Without Insight Forge, a non-technical manager answering the question above would need to:

1. Raise a request with the data team
2. Wait for a developer to write a query joining `customers → accounts → transactions`
3. Receive a spreadsheet with no context, no explanation, and no chart
4. Ask follow-up questions and wait again

That cycle typically takes **hours to days**. Insight Forge collapses it to **seconds**.

More critically: without a system like this, the **semantic layer problem** goes unsolved. Different people use the word "revenue" to mean different things. One analyst sums all transaction amounts; another filters to Salary only. The result is two different numbers circulating in the same meeting. Insight Forge enforces a **single canonical metric dictionary** — every query uses the same definition of every metric, every time.

---

## Our Approach — What Makes This Different

Most text-to-SQL systems are a single LLM call: question in, SQL out. That approach fails in practice because:

- The model hallucinates table names or column types
- No one validates the output before showing it to users
- The insight is presented as a raw table with no explanation
- There is no memory — every question is asked in isolation

Insight Forge uses a **four-agent pipeline** where each agent has a single, bounded responsibility:

```
User Question
      │
      ▼
┌─────────────────────────────┐
│  Agent 1 — Table Selector   │  Reads the schema. Decides which tables
│  (Domain Expert)            │  are needed. Never touches SQL.
└────────────┬────────────────┘
             │  relevant_tables: "customers, accounts, transactions"
             ▼
┌─────────────────────────────┐
│  Agent 2 — SQL Generator    │  Generates one precise SQLite query using
│  (Query Expert)             │  schema rules, metric definitions, and
│                             │  4 few-shot examples. History-aware.
└────────────┬────────────────┘
             │  raw SQL
             ▼
┌─────────────────────────────┐
│  Agent 3 — Execution Engine │  Runs the SQL against the in-memory
│  (Read-only SQLite)         │  database. Returns rows + column names.
└────────────┬────────────────┘
             │  data rows
             ▼
┌─────────────────────────────┐
│  Agent 4 — Insight Generator│  Converts raw rows into a plain-English
│  (Analyst)                  │  summary, 3 specific insights, chart type,
│                             │  confidence score, and relevant caveats.
└────────────┬────────────────┘
             │
             ▼
     Structured Response
  (summary, insights, chart,
   SQL, confidence, caveats)
```

**Each agent makes the next agent's job easier and more accurate.** The Table Selector reduces noise so the SQL Generator does not have to reason over irrelevant tables. The Execution Engine validates the SQL before anything is shown to the user. The Insight Generator turns numbers into meaning.

### Conversation Memory

Insight Forge maintains **session-based conversation history**. Follow-up questions like *"now filter that by Platinum customers"* or *"compare with last month"* work correctly because each agent receives the prior turns as context. Sessions persist for up to 10 turns and can be cleared with a single button.

### Schema-Aware Prompting

Every agent prompt injects the full `schema.md` — a carefully authored file containing exact table definitions, column types, enum values, foreign key rules, join constraints (including the nullable `account_id` on `support_tickets`), and SQLite-specific function guidance. This is the key reason queries are accurate: the model is never guessing about the database structure.

### Metric Consistency

A canonical metric dictionary is hardcoded into every SQL and insight prompt:

- `Revenue = SUM(amount) WHERE category = 'Salary'`
- `Total Spend = SUM(amount) WHERE category != 'Salary'`
- `Avg Resolution Time = AVG(resolution_time)` — unit: **hours**
- And 10 more defined once, enforced everywhere

---

## Implemented Features

- **Natural language to SQL** — type a question, receive a verified SQLite query
- **4-agent pipeline** — Table Selector → SQL Generator → Execution Engine → Insight Generator
- **Conversation memory** — follow-up questions work; sessions persist for up to 10 turns
- **Automatic chart selection** — bar (comparisons), line (time trends), pie (proportions ≤ 6 slices), none (single values)
- **Confidence score** — high / medium / low returned with every response
- **Caveats system** — dataset quirks (seasonal uplifts, anomalies, unit clarifications) flagged automatically when relevant
- **Full SQL transparency** — every response includes the exact SQL that was executed
- **Canonical metric dictionary** — Revenue, Total Spend, Avg Resolution Time, and 10 more defined once and enforced everywhere
- **Session management** — start new conversation, retrieve session history, clear sessions via API
- **Read-only SQLite execution** — data loaded into in-memory database at startup; no writes possible
- **Schema-aware prompting** — `schema.md` injected into every agent for accurate table and column reasoning
- **Few-shot SQL examples** — 4 worked examples in Agent 2 covering the most error-prone join patterns
- **Reactive frontend** — step-by-step agent progress indicators, chart rendering, raw data table, SQL panel

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Language (Backend)** | Python 3.11+ | Core application logic |
| **API Framework** | FastAPI | REST API with async support |
| **Database** | SQLite (in-memory) | Zero-dependency query execution |
| **Data Loading** | Pandas | CSV ingestion into SQLite |
| **LLM Provider** | Groq (free tier) | Fast LLM inference |
| **LLM Model** | `llama-3.1-8b-instant` | Text-to-SQL and insight generation |
| **Environment** | python-dotenv | API key management |
| **Language (Frontend)** | JavaScript (React 18) | UI framework |
| **Build Tool** | Vite | Fast dev server and bundler |
| **Routing** | React Router DOM | Client-side navigation |
| **Styling** | Tailwind CSS | Utility-first CSS |
| **Icons** | Iconify | Icon library |
| **HTTP Client** | Fetch API (native) | Backend communication |
| **Schema Source of Truth** | `schema.md` | Shared across all agents |

---

## Project Structure

```
TALKTODATA/
│
├── Backend/
│   ├── app/
│   │   ├── agents.py          ← 4-agent pipeline (Table Selector, SQL Generator,
│   │   │                         Execution Engine, Insight Generator)
│   │   └── main.py            ← FastAPI app, session management, DB initialisation
│   │
│   ├── Database/
│   │   ├── customers.csv      ← 5,000 synthetic banking customers
│   │   ├── accounts.csv       ← 6,000 accounts (Savings, Checking, Credit Card)
│   │   ├── transactions.csv   ← 15,000 transactions with injected patterns
│   │   ├── support_tickets.csv← 2,000 support tickets with sentiment correlation
│   │   ├── data_dictionary.csv← 19 canonical metric definitions
│   │   └── schema.md          ← Single source of truth for all agent prompts
│   │
│   ├── .env                   ← Your secrets (not committed)
│   ├── .env.example           ← Template for required environment variables
│   ├── prompt.md              ← Notes on prompting strategy
│   └── requirements.txt       ← Python dependencies
│
├── Frontend/
│   ├── src/
│   │   ├── Pages/
│   │   │   └── Home.jsx       ← Main query page with session management
│   │   ├── Components/
│   │   │   ├── QueryInterface.jsx  ← Text input + agent progress indicators
│   │   │   ├── DataDisplay.jsx     ← Chart, table, insights, SQL panel
│   │   │   ├── Navbar.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Documentation.jsx
│   │   │   └── API Reference.jsx
│   │   ├── App.jsx            ← Router and layout shell
│   │   ├── main.jsx           ← React entry point
│   │   └── index.css          ← Tailwind + Google Fonts
│   │
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── venv/                      ← Python virtual environment (not committed)
├── .gitignore
└── README.md                  ← This file
```

---

## Installation and Setup

### Prerequisites

- Python 3.11 or higher
- Node.js 18 or higher
- A free Groq API key → [https://console.groq.com](https://console.groq.com)

---

### Step 1 — Clone the repository

```bash
git clone <your-repo-url>
cd TALKTODATA
```

---

### Step 2 — Set up the Python backend

```bash
# Create and activate a virtual environment
python -m venv venv

# On macOS / Linux:
source venv/bin/activate

# On Windows:
venv\Scripts\activate
```

```bash
# Install Python dependencies
pip install -r requirements.txt
```

---

### Step 3 — Configure environment variables

```bash
# Copy the example env file
cp Backend/.env.example Backend/.env
```

Open `Backend/.env` and add your Groq API key:

```env
GROQ_API_KEY=gsk_your_key_here
```

The `.env.example` file looks like this — do not commit your real key:

```env
GROQ_API_KEY=your_groq_api_key_here
```

---

### Step 4 — Start the backend server

```bash
cd Backend
uvicorn app.main:app --reload --port 8000
```

You should see:

```
🔍 Searching for CSVs in: .../Backend/Database
  ✅ Loaded accounts.csv → table 'accounts' (6,000 rows)
  ✅ Loaded customers.csv → table 'customers' (5,000 rows)
  ✅ Loaded data_dictionary.csv → table 'data_dictionary' (19 rows)
  ✅ Loaded support_tickets.csv → table 'support_tickets' (2,000 rows)
  ✅ Loaded transactions.csv → table 'transactions' (15,000 rows)
  📋 Tables in SQLite: ['accounts', 'customers', 'data_dictionary', 'support_tickets', 'transactions']
INFO:     Uvicorn running on http://127.0.0.1:8000
```

---

### Step 5 — Set up and start the frontend

Open a **new terminal window**:

```bash
cd Frontend
npm install
npm run dev
```

You should see:

```
  VITE v5.x  ready in 300ms
  ➜  Local:   http://localhost:5173/
```

---

### Step 6 — Open the app

Navigate to [http://localhost:5173](http://localhost:5173) in your browser.

Type a question in the input box and press Enter or click Analyze.

---

## Usage Examples

### Basic question

```
What is the total salary income by region?
```

Returns a bar chart of revenue per region with exact INR figures.

---

### Trend analysis

```
Show me monthly spending trends for the last 6 months
```

Returns a line chart of spend over time, with a caveat flagging December's seasonal uplift if December is included.

---

### Anomaly detection

```
Are there any suspicious high-value entertainment transactions at unusual hours?   //giving answer
```

Returns the 15 injected anomalous transactions (Entertainment > ₹8,000 at 03:00 AM) with merchant names, account IDs, and customer segments.

---

### Compliance and risk

```
Which customers with frozen accounts have raised negative sentiment support tickets?
```

Returns a cross-table result joining customers, accounts, and support_tickets — with a note that all negative sentiment tickets are structurally linked to Frozen or Under Review accounts.

---

### Follow-up questions (conversation memory)

```
Turn 1: What is the average resolution time by issue type?  //good
Turn 2: Now filter that to only Negative sentiment tickets
Turn 3: Which region do most of those customers come from?
```

Each follow-up resolves correctly because the session history is passed to every agent.

---











### Direct API call

```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"query": "What is the total spend per customer segment?"}'
```

Response shape:

```json
{
  "session_id": "abc-123",
  "data": [...],
  "columns": ["segment", "total_spend_inr"],
  "sql": "SELECT c.segment, SUM(t.amount) AS total_spend_inr FROM ...",
  "relevant_tables": "customers, accounts, transactions",
  "insights": {
    "summary": "Platinum customers account for the highest total spend.",
    "insights": ["...", "...", "..."],
    "chartType": "bar",
    "chartConfig": {"xAxis": "segment", "yAxis": "total_spend_inr"},
    "confidence": "high",
    "caveats": []
  },
  "turn": 1
}
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/analyze` | Run a natural language query |
| `GET` | `/api/session/{session_id}` | Retrieve full session history |
| `DELETE` | `/api/session/{session_id}` | Clear a session |

**Request body for `/api/analyze`:**

```json
{
  "query": "string — your natural language question",
  "session_id": "string — optional, omit on first query"
}
```

---

## The Dataset

The system ships with a purpose-built synthetic banking dataset containing no PII.

| Table | Rows | Description |
|---|---|---|
| `customers` | 5,000 | Age, job type, region, segment, active status |
| `accounts` | 6,000 | Type, balance, open date, status (Active / Frozen / Under Review) |
| `transactions` | 15,000 | Date, datetime, amount, category, merchant |
| `support_tickets` | 2,000 | Issue type, sentiment, resolution time (hours) |
| `data_dictionary` | 19 | Canonical metric definitions |

**Embedded test patterns (designed to evaluate AI reasoning):**

| Pattern | What it tests |
|---|---|
| 15 Entertainment transactions > ₹8,000 at 03:00 AM | Anomaly detection |
| December Travel and Groceries +30% uplift | Seasonality reasoning |
| Tech/West salary frequency –15% in last 2 months | Driver / "why did X drop" detection |
| North region +10% Retired customers | Demographic bias detection |
| All Negative sentiment tickets → Frozen/Under Review accounts | Cross-table correlation |
| Exactly 200 customers with both Savings + Credit Card | Multi-account aggregation |
| 5% of accounts Frozen or Under Review | Compliance and risk filtering |

---

## Architecture Notes

**Why in-memory SQLite?**
The entire dataset loads into RAM at startup. Queries execute in microseconds with no network latency. No database setup is required by the evaluator — clone and run.

**Why Groq + llama-3.1-8b-instant?**
Groq's free tier delivers token speeds of 700–800 tokens/second on a small model. The `8b-instant` model is fast enough for real-time response while being capable enough for structured SQL generation with detailed schema prompting. The multi-agent design compensates for any capability gap — each agent has a narrow task rather than one model doing everything at once.

**Why a 4-agent pipeline instead of one LLM call?**
A single call produces SQL and explains it in the same pass — but it conflates two very different tasks (structured query generation vs. natural language explanation) with no validation step in between. Separating concerns means each agent can be prompted, tested, and improved independently.

**Why `schema.md` as a file?**
The schema is read at startup and injected into every prompt. Changing a column name, adding a table, or updating a join rule requires editing one file — not hunting through agent code. It also means adapting the system to a different dataset is a documentation task, not a code task.

---

## Limitations

- **Single dataset** — Insight Forge is configured for the banking dataset included in `Backend/Database/`. Adapting it to a different dataset requires updating `schema.md` and `data_dictionary.csv`.
- **No persistent storage** — the in-memory SQLite database and session store reset when the server restarts. Sessions are not written to disk.
- **Session memory is in-process** — multiple Uvicorn workers would have separate session stores. For production, sessions would need a shared store such as Redis.
- **No SQL retry** — if Agent 3 throws an execution error, the error is returned to the user rather than automatically retried with a corrected query.
- **No authentication** — the API is open. For production use, authentication and rate limiting would be required.
- **Chart rendering is client-side only** — there is no server-side chart export.

---

## Future Improvements

- **SQL retry loop** — if Agent 3 throws an error, pass the failed SQL and the error message back to Agent 2 with "this query failed, fix it" and retry once automatically.
- **Semantic caching** — hash normalized queries and cache results to avoid redundant LLM calls for repeated questions.
- **Multi-dataset support** — allow users to upload their own CSV files and auto-generate `schema.md` from the uploaded data.
- **Persistent sessions** — store conversation history in a lightweight database so sessions survive server restarts.
- **Voice input** — accept spoken questions via Web Speech API; narrate summaries back.
- **Export** — download results as CSV or the chart as PNG directly from the UI.
- **Suggested questions** — surface 3–5 example questions on load to guide new users.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Yes | Your Groq API key from [console.groq.com](https://console.groq.com) |

See `Backend/.env.example` for the template.

---

## Open Source Compliance

This project is submitted under **Apache License 2.0** in accordance with the NatWest Group hackathon terms.

All commits are signed off in compliance with the **Developer Certificate of Origin (DCO)**:

```bash
git commit -s -m "your commit message"
```

All libraries used are open-source and Apache 2.0 / MIT compatible:

- FastAPI (MIT), Uvicorn (BSD), Pandas (BSD), Groq Python SDK (Apache 2.0)
- React (MIT), Vite (MIT), Tailwind CSS (MIT), React Router (MIT), Iconify (MIT)

No proprietary data, confidential company information, or real PII is included in this repository.

---

*Built for the NatWest Group — Code for Purpose India Hackathon.*
*Insight Forge: because data insight should not require gravity-defying technical skill.*



















1)add references also
2) we didn't use a single csv file as we don't want to give whole data to the llm.
3)nonn technical person don't havea schema how will he upload one.
4)