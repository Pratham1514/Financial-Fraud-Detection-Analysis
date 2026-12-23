# Data Dictionary — Financial Fraud Detection Analytics

> **Synthetic Dataset Disclosure:** All `285,000` transactions, customer IDs, merchant categories, amounts, risk scores, and fraud labels are **simulated** solely for analytics demonstration. They do not represent any real bank, payment processor, or customer.

## Primary Table: `fact_transactions` (`285,000` cleaned rows)
| Column | Type | Description |
|---|---|---|
| `transaction_id` | VARCHAR(16) PK | Unique transaction ID (`TXN-000001`–`TXN-285000`) |
| `timestamp` / `tx_date` | DATETIME / DATE | Transaction time (`2025-01-01` to `2026-12-20`) |
| `customer_id` | VARCHAR(16) | Simulated account ID (`CUST-00001`–`CUST-42000`) |
| `channel` | VARCHAR(30) | `UPI`, `Credit Card`, `Debit Card`, `Net Banking`, `Digital Wallet` |
| `merchant_category` | VARCHAR(40) | 12 merchant verticals (`Unknown` for 120 cleaned nulls) |
| `city` | VARCHAR(60) | 14 Indian metros (`Unknown` for 180 cleaned nulls) |
| `device_type` | VARCHAR(30) | `Android App`, `iOS App`, `Web Browser`, `POS Terminal` |
| `customer_segment` | VARCHAR(30) | `Mass Market`, `Affluent`, `Business`, `Student` |
| `amount_inr` | DECIMAL(12,2) | Transaction value in INR (`₹45`–`₹5,00,000`) |
| `is_international` | TINYINT(1) | `1` for cross-border merchant transactions |
| `is_new_device` | TINYINT(1) | `1` when device is newly seen for customer |
| `is_night_tx` | TINYINT(1) | `1` for `00:00–04:59` IST window |
| `tx_count_1h` | INT | Transactions initiated in trailing 1 hour (`1–12`) |
| `account_age_months` | INT | Account tenure (`1–180` months) |
| `distance_km` | DECIMAL(8,1) | Distance from customer home city |
| `risk_score` | TINYINT | Composite rule-engine risk score (`1–99`) |
| `risk_tier` | VARCHAR(20) | `Low (1–34)`, `Medium (35–59)`, `High (60–77)`, `Critical (78–99)` |
| `status` | VARCHAR(35) | `Flagged & Blocked`, `Declined (False Positive)`, `Under Review`, `Approved` |
| `is_fraud` | TINYINT(1) | Ground-truth simulated fraud label (`1` = `2,979` cases, `1.05%`) |
| `fraud_amount_inr` | DECIMAL(12,2) | `amount_inr` when `is_fraud = 1`, else `0` |
| `prevented_amount_inr` | DECIMAL(12,2) | `amount_inr` when `is_fraud = 1` & `status = 'Flagged & Blocked'` |
