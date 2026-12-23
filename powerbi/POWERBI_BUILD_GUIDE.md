# Power BI Build Guide — Financial Fraud Detection Analytics

## 1. Data Load
Import `data/raw/fraud_transactions_raw.csv.gz` (or decompress first) plus `data/cleaned/dim_city.csv`, or import the pre-aggregated tables in `data/cleaned/` for ultra-fast `.pbix` rendering.

Connect `fact_transactions[city]` → `dim_city[city]` (`* → 1`, single direction).

## 2. Theme
**View → Themes → Browse for themes →** `powerbi/fintech_risk_theme.json`.

## 3. Core DAX Measures (`_Measures`)
```dax
Total Transactions = COUNTROWS(fact_transactions)
Confirmed Fraud Cases = SUM(fact_transactions[is_fraud])
Fraud Rate % = DIVIDE([Confirmed Fraud Cases], [Total Transactions], 0)
Total Volume (INR) = SUM(fact_transactions[amount_inr])
Fraud Exposure (INR) = SUM(fact_transactions[fraud_amount_inr])
Prevented Loss (INR) = SUM(fact_transactions[prevented_amount_inr])
Value Blocked % = DIVIDE([Prevented Loss (INR)], [Fraud Exposure (INR)], 0)
Blocked Fraud Cases = CALCULATE([Confirmed Fraud Cases], fact_transactions[status] = "Flagged & Blocked")
Recall (Auto-Block) % = DIVIDE([Blocked Fraud Cases], [Confirmed Fraud Cases], 0)
False Positives = CALCULATE([Total Transactions], fact_transactions[status] = "Declined (False Positive)")
Precision (Auto-Block) % = DIVIDE([Blocked Fraud Cases], [Blocked Fraud Cases] + [False Positives], 0)
```

## 4. Recommended 3 Pages
1. **Risk Command Center:** 6 KPI cards, Monthly dual-axis Fraud Trend, Channel Risk bar, Merchant × Channel matrix heatmap, India Bubble Map (`dim_city[lat]`, `lon`).
2. **Patterns & Anomalies:** 24-Hour Fraud Curve, Amount Band bar, Behavioral Driver Lift table, Device/Segment split.
3. **Alert Triage Queue:** Filtered table (`risk_score >= 60`) with conditional formatting on `status` and `risk_score`.
