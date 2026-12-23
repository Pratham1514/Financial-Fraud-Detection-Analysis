# Data Validation & KPI Reconciliation Report

## 1. Raw Data Quality Issues Remediated (ETL Audit)
| Anomaly Injected in Raw CSV | Count | Remediation |
|---|---|---|
| Duplicate `transaction_id` rows | `15` | Deduplicated keeping first occurrence (`285,015 → 285,000`) |
| Lowercase / trailing whitespace in `channel` | `90` | Trimmed and normalized to canonical Title Case |
| Missing `city` values | `180` | Standardized to `'Unknown'` (retained in SQL totals; excluded from city map/cube) |
| Missing `merchant_category` values | `120` | Standardized to `'Unknown'` (retained in SQL totals; excluded from matrix cube) |
| Negative corrupted `amount_inr` values | `30` | Corrected via absolute value validation |

## 2. SQL vs. Python Reconciliation (`18 / 18` PASS — `0.0000` Difference)
See `data/cleaned/kpi_reconciliation.csv` and `sql/03_kpi_reconciliation.sql`. All 18 KPIs match identically between Python (`pandas`) and SQL (`SQLite`-verified MySQL 8.0 DDL/queries):
- `total_transactions`: **`285,000`** (`PASS`, diff `0.0`)
- `total_fraud_cases`: **`2,979`** (`PASS`, diff `0.0`)
- `fraud_rate_pct`: **`1.0453%`** (`PASS`, diff `0.0`)
- `total_volume_inr`: **`₹1,40,48,02,660.03`** (`PASS`, diff `0.0`)
- `fraud_exposure_inr`: **`₹3,52,24,751.48`** (`PASS`, diff `0.0`)
- `prevented_amount_inr`: **`₹67,65,999.37`** (`PASS`, diff `0.0`)
- `blocked_fraud_cases`: **`294`** (`PASS`, diff `0.0`)
- `false_positive_declines`: **`136`** (`PASS`, diff `0.0`)
- `under_review_alerts`: **`1,871`** (`PASS`, diff `0.0`)
