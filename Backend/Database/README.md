# Talk-to-Data Dataset — AI System README

> **Purpose of this document:** This README is written for an AI assistant (LLM) that will answer natural-language questions over this dataset. It describes every table, every column, all relationships, business definitions, data quirks, injected anomalies, and query guidance. Read this fully before generating any SQL or analysis.

---

## 1. Dataset Overview

| Property | Value |
|---|---|
| Domain | Retail banking / personal finance |
| Tables | 5 |
| Total rows | ~28,000 |
| Primary currency / unit | INR (Indian Rupees) |
| Date range (transactions) | 2019 – 2025 |
| Referential integrity | Clean — zero orphaned foreign keys |

---

## 2. Schema Diagram (Entity Relationships)

```
customers (5,000 rows)
    │
    ├──< accounts (6,000 rows)          [customer_id FK]
    │       │
    │       └──< transactions (15,000 rows)   [account_id FK]
    │
    ├──< support_tickets (2,000 rows)   [customer_id FK, account_id FK nullable]
    │
    └── (referenced by) data_dictionary (19 rows — metric definitions only, not a fact table)
```

**Cardinality:**
- One customer → many accounts (avg ~1.7 accounts per customer)
- One account → many transactions
- One customer → many support tickets
- Support tickets link to both `customer_id` (always) and `account_id` (nullable — see §4.4)

---

## 3. Table Definitions

### 3.1 `customers` — 5,000 rows

The master customer table. Every other table traces back here via `customer_id`.

| Column | Type | Description | Allowed Values / Notes |
|---|---|---|---|
| `customer_id` | string PK | Unique customer identifier | Format: `C0001` – `C5000` |
| `name` | string | Full name of the customer | — |
| `age` | integer | Age in years | Range: ~18–80 |
| `job_type` | string | Employment category | `Retired`, `Blue-collar`, `Healthcare`, `Student`, `Tech` |
| `region` | string | Geographic region | `North`, `South`, `East`, `West` |
| `segment` | string | Value tier assigned to customer | `Platinum`, `Gold`, `Silver` (see §6.2 for criteria) |
| `is_active` | boolean | Whether customer account is active | `True` / `False` |

**Known patterns / injected signals:**
- Platinum customers skew older (avg age ≥ 45) and are predominantly `Tech` or `Healthcare` workers.
- `North` region has an intentionally elevated proportion of `Retired` customers (~10% above other regions). This tests demographic bias detection.

---

### 3.2 `accounts` — 6,000 rows

Each customer may hold one or more accounts. 3,531 out of 5,000 customers have at least one account.

| Column | Type | Description | Allowed Values / Notes |
|---|---|---|---|
| `account_id` | string PK | Unique account identifier | Format: `A0001` – `A6000` |
| `customer_id` | string FK | Links to `customers.customer_id` | Always valid — no orphans |
| `type` | string | Type of account | `Savings`, `Checking`, `Credit Card` |
| `balance` | float | Current running balance in INR | Range: ~2,310 – ~4,998,435. This is a net cumulative balance, not a statement snapshot. Use for wealth segmentation. |
| `open_date` | string (ISO date) | Date account was opened | Format: `YYYY-MM-DD`. Range: 2019–2024. |
| `status` | string | Current account status | `Active`, `Frozen`, `Under Review` |

**Known patterns:**
- ~5% of accounts are `Frozen` or `Under Review` (risky accounts).
- Exactly 200 customers hold both a `Savings` AND a `Credit Card` account (used to test cross-account aggregation queries).

---

### 3.3 `transactions` — 15,000 rows

All financial transactions linked to accounts.

| Column | Type | Description | Allowed Values / Notes |
|---|---|---|---|
| `transaction_id` | string PK | Unique transaction identifier | Format: `T00001` – `T15000` |
| `account_id` | string FK | Links to `accounts.account_id` | Always valid — no orphans |
| `date` | string (ISO date) | Transaction date | Format: `YYYY-MM-DD` |
| `datetime` | string (ISO datetime) | Combined date + time of transaction | Format: `YYYY-MM-DD HH:MM`. Use this column for time-of-day analysis. |
| `amount` | float | Transaction amount in INR | Always positive. Context (income vs spend) is determined by `category`. |
| `category` | string | Spending or income category | `Salary`, `Rent`, `Groceries`, `Travel`, `Entertainment`, `Utilities` |
| `merchant` | string | Name of merchant or payer | Free text — varies widely |

**Category semantics:**
- `Salary` = income/credit. All other categories = expenditure/debit.
- When calculating net cash flow: `Revenue = SUM(amount) WHERE category = 'Salary'`; `Total Spend = SUM(amount) WHERE category != 'Salary'`

**Injected anomalies (intentional — for testing):**
- **Nighttime entertainment anomalies:** 15 transactions exist with `category = 'Entertainment'`, `amount > 8,000 INR`, and `datetime` showing hour `03:00`. These are deliberately injected to test anomaly detection. Flag these in any anomaly-detection query.
- **December seasonal uplift:** Travel and Groceries amounts in December are inflated by ~30%. Tests seasonality detection.
- **Tech/West salary drop:** Transactions where `category = 'Salary'` and the linked customer has `job_type = 'Tech'` and `region = 'West'` have a ~15% frequency reduction in the last 2 months. Tests "why did X drop?" pattern queries.

---

### 3.4 `support_tickets` — 2,000 rows

Customer support interactions. Each ticket links to a customer and optionally to a specific account.

| Column | Type | Description | Allowed Values / Notes |
|---|---|---|---|
| `ticket_id` | string PK | Unique ticket identifier | Format: `TK0001` – `TK2000` |
| `customer_id` | string FK | Links to `customers.customer_id` | Always valid |
| `account_id` | string FK (nullable) | Links to `accounts.account_id` | **Nullable** — 431 tickets (~22%) have NULL here. See note below. |
| `issue_type` | string | Category of support issue | `Card Renewal`, `Failed Transaction`, `Fee Dispute`, `Login Error` |
| `sentiment` | string | Customer sentiment of the interaction | `Positive`, `Neutral`, `Negative` |
| `resolution_time` | integer | Hours taken to resolve the ticket | Range: 1–120 hours (integers). 120h = 5 days max. |

**Nullable `account_id` — important:**
431 tickets have `account_id = NULL`. These belong to customers who have no accounts in the `accounts` table (e.g. a user who filed a `Login Error` before opening any account). **Always use `LEFT JOIN` when joining `support_tickets` to `accounts`.** An `INNER JOIN` will silently drop these 431 rows.

**Known patterns:**
- All `Negative` sentiment tickets are linked to customers whose accounts have `status = 'Frozen'` or `'Under Review'`. This is intentional — tests whether the model can discover cross-table sentiment drivers.
- `Card Renewal`, `Failed Transaction`, `Fee Dispute` tickets are mapped to `Credit Card` or `Checking` accounts where available.

---

### 3.5 `data_dictionary` — 19 rows

A reference table of pre-defined business metrics. This is **not a fact table** — do not aggregate it. Use it to understand what calculated metrics mean and how to construct them.

| Column | Description |
|---|---|
| `metric_name` | Name of the business metric |
| `table` | Which table the metric is derived from |
| `formula_definition` | SQL-like formula to compute the metric |
| `description` | Plain-English description |
| `notes` | Caveats, injected signals, or usage guidance |

---

## 4. Join Paths

### Standard joins

```sql
-- Customer → Account → Transactions (two-hop for customer-level spend)
SELECT c.customer_id, c.name, SUM(t.amount) AS total_spend
FROM customers c
JOIN accounts a ON c.customer_id = a.customer_id
JOIN transactions t ON a.account_id = t.account_id
WHERE t.category != 'Salary'
GROUP BY c.customer_id, c.name;

-- Customer → Support Tickets (always LEFT JOIN for account)
SELECT c.name, st.issue_type, st.sentiment, a.type AS account_type
FROM customers c
JOIN support_tickets st ON c.customer_id = st.customer_id
LEFT JOIN accounts a ON st.account_id = a.account_id;  -- LEFT JOIN — account_id is nullable

-- Account balance vs spend
SELECT a.account_id, a.balance, SUM(t.amount) AS total_transacted
FROM accounts a
JOIN transactions t ON a.account_id = t.account_id
GROUP BY a.account_id, a.balance;
```

### Cross-table analysis path (customer → ticket → account → transactions)

```sql
SELECT c.customer_id, c.segment, st.sentiment,
       a.status, SUM(t.amount) AS total_spend
FROM customers c
JOIN support_tickets st ON c.customer_id = st.customer_id
LEFT JOIN accounts a ON st.account_id = a.account_id
LEFT JOIN transactions t ON a.account_id = t.account_id
WHERE t.category != 'Salary'
GROUP BY c.customer_id, c.segment, st.sentiment, a.status;
```

---

## 5. Business Metric Definitions

These are the canonical definitions to use for any metric. Do not deviate from these formulas.

| Metric | Formula | Notes |
|---|---|---|
| **Revenue** | `SUM(amount) WHERE category = 'Salary'` | Income / credits only |
| **Total Spend** | `SUM(amount) WHERE category IN ('Groceries','Travel','Rent','Entertainment','Utilities')` | All non-salary outflows |
| **Entertainment Spend** | `SUM(amount) WHERE category = 'Entertainment'` | Contains 15 injected anomalous records |
| **Travel Spend** | `SUM(amount) WHERE category = 'Travel'` | +30% December seasonal uplift applied |
| **Grocery Spend** | `SUM(amount) WHERE category = 'Groceries'` | +30% December seasonal uplift applied |
| **Anomalous Transactions** | `COUNT(*) WHERE category = 'Entertainment' AND amount > 8000 AND HOUR(datetime) = 3` | 15 injected records |
| **Active Accounts** | `COUNT(account_id) WHERE status = 'Active'` | |
| **Risky Accounts** | `COUNT(account_id) WHERE status IN ('Frozen','Under Review')` | ~5% of total |
| **Multi-Account Customers** | `COUNT(DISTINCT customer_id) WHERE customer holds both Savings AND Credit Card` | Exactly 200 customers |
| **Negative Sentiment Tickets** | `COUNT(ticket_id) WHERE sentiment = 'Negative'` | All linked to Frozen/Under Review accounts |
| **Avg Resolution Time** | `AVG(resolution_time)` | Unit: **hours**. Range 1–120. |
| **Platinum Customer Count** | `COUNT(customer_id) WHERE segment = 'Platinum'` | Avg age ≥ 45; mostly Tech/Healthcare |
| **Tech West Salary Drop** | `SUM(amount) WHERE category='Salary' AND job_type='Tech' AND region='West' AND date >= last 2 months` | 15% frequency reduction injected |
| **December Seasonal Uplift** | `SUM(amount) WHERE MONTH(date)=12 AND category IN ('Travel','Groceries')` | 30% uplift applied |
| **North Retired Ratio** | `COUNT(*) WHERE region='North' AND job_type='Retired' / COUNT(*) WHERE region='North'` | ~10% elevated vs other regions |

---

## 6. Segment & Enumeration Reference

### 6.1 Account types
| Value | Meaning |
|---|---|
| `Savings` | Standard savings account |
| `Checking` | Current/checking account for day-to-day transactions |
| `Credit Card` | Credit card account |

### 6.2 Customer segments
| Value | Criteria (approximate) | Typical profile |
|---|---|---|
| `Platinum` | Highest-value customers | Age ≥ 45, Tech or Healthcare job type |
| `Gold` | Mid-tier | Mixed age and job type |
| `Silver` | Entry-tier | Younger, Student or Blue-collar more common |

> Note: Segment is pre-assigned in the dataset and is not computed dynamically from balance or spend. Do not try to derive it.

### 6.3 Account status
| Value | Meaning |
|---|---|
| `Active` | Normal operating account |
| `Frozen` | Account suspended — no transactions allowed |
| `Under Review` | Compliance review in progress |

### 6.4 Support ticket issue types
| Value | Typical account type linked |
|---|---|
| `Card Renewal` | Credit Card or Checking |
| `Failed Transaction` | Credit Card or Checking |
| `Fee Dispute` | Credit Card or Checking |
| `Login Error` | Any (or NULL account_id) |

---

## 7. Data Quality Notes

| Issue | Detail | Action |
|---|---|---|
| `support_tickets.account_id` is nullable | 431 rows (~22%) have no account linked | Always `LEFT JOIN` when joining tickets to accounts |
| `transactions.amount` is always positive | Direction (credit/debit) is encoded in `category`, not the sign of `amount` | Filter by `category` to distinguish income from spend |
| `accounts.balance` is a running balance | Not a point-in-time snapshot — reflects current net position | Do not treat as "total ever deposited" |
| `customers` without accounts | 1,469 customers have no entries in `accounts` | Expected — `LEFT JOIN` from customers to accounts |
| Injected anomalies | See §3.3 for the 3 injected patterns in `transactions` | These are real rows — include them in aggregations unless specifically filtering for clean data |

---

## 8. Query Guidelines for AI

1. **Use `LEFT JOIN` from `customers` to `accounts`** — not all customers have accounts.
2. **Use `LEFT JOIN` from `support_tickets` to `accounts`** — `account_id` is nullable.
3. **Never `INNER JOIN` `support_tickets` to `accounts`** — you will lose 431 rows silently.
4. **`amount` is always positive** — use `category` to determine income vs spend.
5. **`resolution_time` unit is hours** — when reporting, say "X hours" not "X minutes".
6. **For customer-level transaction aggregations**, always go `customers → accounts → transactions` (two hops). There is no direct `customer_id` on the `transactions` table.
7. **For time-of-day analysis**, use the `datetime` column (e.g. `HOUR(datetime)`), not the `date` column alone.
8. **December figures for Travel and Groceries are inflated ~30%** — flag this when discussing December spending patterns.
9. **The `data_dictionary` table is for reference only** — never `SUM` or `COUNT` rows from it.
10. **Segment (`Platinum`/`Gold`/`Silver`) is pre-assigned** — do not attempt to derive or recalculate it from other columns.

---

## 9. File Inventory

| File | Description | Rows |
|---|---|---|
| `customers.csv` | Master customer table | 5,000 |
| `accounts.csv` | Bank accounts per customer | 6,000 |
| `transactions.csv` | Financial transactions (includes `datetime` column) | 15,000 |
| `support_tickets.csv` | Support interactions (includes `account_id` FK) | 2,000 |
| `data_dictionary.csv` | Business metric definitions | 19 |

---

*This README was generated as part of dataset preparation for a talk-to-data LLM system. Last updated: 2026-04-11.*
