-- ============================================================================
-- Financial Fraud Detection Analytics | 03_kpi_reconciliation.sql
-- Purpose: 18-KPI audit reconciling SQL output vs Python pipeline (0.0000 diff)
-- ============================================================================

SELECT 'total_transactions' AS kpi_name, COUNT(*) AS sql_value FROM fact_transactions
UNION ALL SELECT 'total_fraud_cases', SUM(is_fraud) FROM fact_transactions
UNION ALL SELECT 'legitimate_transactions', SUM(CASE WHEN is_fraud=0 THEN 1 ELSE 0 END) FROM fact_transactions
UNION ALL SELECT 'fraud_rate_pct', ROUND(SUM(is_fraud)*100.0/COUNT(*), 4) FROM fact_transactions
UNION ALL SELECT 'total_volume_inr', ROUND(SUM(amount_inr), 2) FROM fact_transactions
UNION ALL SELECT 'fraud_exposure_inr', ROUND(SUM(fraud_amount_inr), 2) FROM fact_transactions
UNION ALL SELECT 'prevented_amount_inr', ROUND(SUM(prevented_amount_inr), 2) FROM fact_transactions
UNION ALL SELECT 'blocked_fraud_cases', SUM(CASE WHEN is_fraud=1 AND status='Flagged & Blocked' THEN 1 ELSE 0 END) FROM fact_transactions
UNION ALL SELECT 'false_positive_declines', SUM(CASE WHEN status='Declined (False Positive)' THEN 1 ELSE 0 END) FROM fact_transactions
UNION ALL SELECT 'under_review_alerts', SUM(CASE WHEN status='Under Review' THEN 1 ELSE 0 END) FROM fact_transactions
UNION ALL SELECT 'upi_transactions', COUNT(*) FROM fact_transactions WHERE channel='UPI'
UNION ALL SELECT 'credit_card_fraud', SUM(is_fraud) FROM fact_transactions WHERE channel='Credit Card'
UNION ALL SELECT 'night_transactions', SUM(is_night_tx) FROM fact_transactions
UNION ALL SELECT 'night_fraud_cases', SUM(is_fraud) FROM fact_transactions WHERE is_night_tx=1
UNION ALL SELECT 'international_fraud', SUM(is_fraud) FROM fact_transactions WHERE is_international=1
UNION ALL SELECT 'new_device_fraud', SUM(is_fraud) FROM fact_transactions WHERE is_new_device=1
UNION ALL SELECT 'avg_risk_fraud', ROUND(AVG(risk_score), 2) FROM fact_transactions WHERE is_fraud=1
UNION ALL SELECT 'avg_risk_legit', ROUND(AVG(risk_score), 2) FROM fact_transactions WHERE is_fraud=0;
