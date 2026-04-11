# 🐦‍🔥🔥 **Data Generation Prompt** 🔥🐦‍🔥

Synthetic Banking Dataset Generation for Self-Service Intelligence Tool

# Objective

Generate four relational CSV files for a banking Self-Service Intelligence analytics tool.
The datasets must be logically linked using relational keys and include intentional statistical patterns, anomalies, and correlations designed to evaluate an AI system’s reasoning, trend detection, and anomaly identification capabilities.

The dataset must remain clean, consistent, and fully relational so that analytical systems can produce verified insights rather than hallucinated results.

All data must be synthetic and must not contain any personally identifiable information (PII).

# Dataset Structure

## Table 1: `customers.csv`

Total Records: 1,000

### Attributes

- customer_id
  - Unique identifier
  - Format: `C001`, `C002`, `C003` ...

- name
  - Synthetic full name (generated)

- age
  - Integer range: 18 – 80

- job_type
  - Categorical field
  - Possible values:
    - Tech
    - Healthcare
    - Student
    - Retired
    - Blue-collar

- region
  - Geographic region of the customer
  - Values:
    - North
    - South
    - East
    - West

- segment
  - Customer value segment
  - Values:
    - Silver
    - Gold
    - Platinum

- is_active
  - Boolean (`True` / `False`)

---

### Constraints

1. Segment Bias

- Customers in the Platinum segment must:
  - Have an average age ≥ 45
  - Primarily work in Tech or Healthcare

2. Geographic Spread

- Customers should be evenly distributed across regions
- Exception:
  - The North region must contain 10% more "Retired" customers
  - This pattern is used to test demographic trend analysis

---

# Table 2: `accounts.csv`

Total Records: 1,200

### Attributes

- account_id
  - Unique identifier
  - Format: `A001`, `A002`, `A003` ...

- customer_id
  - Foreign key referencing `customers.csv`

- type
  - Account type
  - Values:
    - Savings
    - Checking
    - Credit Card

- balance
  - Float
  - Range: 0.00 – 5000000.00

- open_date
  - Date format: `YYYY-MM-DD`
  - Must fall within the last 8 years

- status
  - Account status
  - Values:
    - Active
    - Frozen
    - Under Review

---

### Constraints

1. Multi-Account Users

- Exactly 200 customers must have both:
  - a Savings account
  - a Credit Card account

This supports testing cross-account aggregation queries.

2. Risk Status Distribution

- 5% of accounts must have status:
  - `Frozen`
  - or `Under Review`

This allows testing:

- compliance filtering
- risk analysis
- support ticket correlation

---

# Table 3: `transactions.csv`

Total Records: 3,000

### Attributes

- transaction_id
  - Unique identifier
  - Format: `T001`, `T002`, `T003` ...

- account_id
  - Foreign key referencing `accounts.csv`

- date
  - Format: `YYYY-MM-DD`
  - Must fall within the last 12 months

- amount
  - Float

- category
  - Values:
    - Salary
    - Groceries
    - Travel
    - Rent
    - Entertainment
    - Utilities

- merchant
  - Synthetic merchant name (store/company)

- timestamp
  - Time of transaction (HH:MM format)

---

### Constraints

#### 1. “Why Pattern” (Trend Detection)

For Tech workers located in the West region:

- Decrease Salary transactions by 15%
- Only for the last 2 months
- This pattern is designed to test the AI’s ability to identify drivers behind declining income trends

---

#### 2. Seasonality Pattern

During December:

Increase spending by 30% in categories:

- Travel
- Groceries

This pattern allows testing of time-based comparison analysis.

---

#### 3. Anomaly Injection

Insert 15 anomalous transactions with the following characteristics:

- Amount greater than $8,000
- Category: Entertainment
- Time: 03:00 AM

Purpose:

- Detect unexpected spikes
- Test anomaly detection capabilities.

---

# Table 4: `support_tickets.csv`

Total Records: 500

### Attributes

- ticket_id
  - Unique identifier

- customer_id
  - Foreign key referencing `customers.csv`

- issue_type
  - Values:
    - Failed Transaction
    - Card Renewal
    - Fee Dispute
    - Login Error

- sentiment
  - Customer sentiment
  - Values:
    - Positive
    - Neutral
    - Negative

- resolution_time
  - Integer representing hours to resolve

---

### Constraints

#### Correlation Requirement

Tickets marked with Negative sentiment must be linked to customers whose accounts were marked as:

- `Frozen`
- or `Under Review`

This creates a cross-table relationship enabling AI systems to detect:

Support complaints ↔ account status anomalies

---

# System & Compliance Constraints

## 1. Semantic Layer / Metric Definitions

A separate metadata file or data dictionary must be generated defining key business metrics.

Example metric:

Revenue

Definition:

```
Revenue = SUM(amount)
WHERE category = "Salary"
FROM transactions.csv
```

---

## 2. Data Privacy

- All names must be synthetic
- No real identities, banks, or companies
- Dataset must contain no PII

---

## 3. Data Integrity

The dataset must be fully relational and clean:

- No orphan records
- No missing foreign keys
- No inconsistent references

This ensures the analytics engine produces verified insights rather than hallucinated results.

---

## 4. Output Format

All tables must be exported as standard CSV files:

- `customers.csv`
- `accounts.csv`
- `transactions.csv`
- `support_tickets.csv`

This format ensures:

- high portability
- fast ingestion
- compatibility with BI and AI tools

---

# Summary

The generated dataset must simulate a realistic banking environment while embedding:

- demographic biases
- economic trends
- seasonal spending patterns
- anomalies
- support correlations

These characteristics will enable advanced AI systems to test capabilities such as:

- trend analysis
- driver identification
- anomaly detection
- cross-table reasoning
- customer experience insights
