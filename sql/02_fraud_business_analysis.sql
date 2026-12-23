-- ============================================================================
-- Financial Fraud Detection Analytics | 02_fraud_business_analysis.sql
-- Dialect: MySQL 8.0+ (CTEs & Window Functions)
-- Author: Prathamesh Gite
-- ============================================================================

-- 1. Executive Fraud KPIs & Financial Exposure
SELECT
    COUNT(*) AS total_transactions,
    SUM(is_fraud) AS confirmed_fraud_cases,
    ROUND(SUM(is_fraud) * 100.0 / COUNT(*), 2) AS fraud_rate_pct,
    ROUND(SUM(amount_inr), 2) AS total_volume_inr,
    ROUND(SUM(fraud_amount_inr), 2) AS gross_fraud_exposure_inr,
    ROUND(SUM(prevented_amount_inr), 2) AS prevented_loss_inr,
    ROUND(SUM(prevented_amount_inr) * 100.0 / NULLIF(SUM(fraud_amount_inr), 0), 2) AS value_blocked_pct
FROM fact_transactions;

-- 2. Monthly Fraud Trend & MoM Growth (LAG Window Function)
WITH monthly AS (
    SELECT
        year_month,
        COUNT(*) AS transactions,
        SUM(is_fraud) AS fraud_cases,
        ROUND(SUM(fraud_amount_inr), 2) AS fraud_exposure_inr
    FROM fact_transactions
    GROUP BY year_month
)
SELECT
    year_month,
    transactions,
    fraud_cases,
    ROUND(fraud_cases * 100.0 / transactions, 2) AS fraud_rate_pct,
    fraud_exposure_inr,
    ROUND(
        (fraud_cases - LAG(fraud_cases) OVER (ORDER BY year_month)) * 100.0
        / NULLIF(LAG(fraud_cases) OVER (ORDER BY year_month), 0),
        2
    ) AS mom_fraud_growth_pct
FROM monthly
ORDER BY year_month;

-- 3. Payment Channel Risk Breakdown
SELECT
    channel,
    COUNT(*) AS transactions,
    SUM(is_fraud) AS fraud_cases,
    ROUND(SUM(is_fraud) * 100.0 / COUNT(*), 2) AS fraud_rate_pct,
    ROUND(SUM(fraud_amount_inr), 2) AS fraud_exposure_inr,
    ROUND(SUM(prevented_amount_inr), 2) AS prevented_inr
FROM fact_transactions
GROUP BY channel
ORDER BY fraud_exposure_inr DESC;

-- 4. Merchant Category × Channel Risk Matrix
SELECT
    merchant_category,
    channel,
    COUNT(*) AS transactions,
    SUM(is_fraud) AS fraud_cases,
    ROUND(SUM(is_fraud) * 100.0 / COUNT(*), 2) AS fraud_rate_pct
FROM fact_transactions
WHERE merchant_category <> 'Unknown'
GROUP BY merchant_category, channel
ORDER BY fraud_rate_pct DESC
LIMIT 25;

-- 5. City-Level Fraud Hotspot Ranking
SELECT
    city,
    COUNT(*) AS transactions,
    SUM(is_fraud) AS fraud_cases,
    ROUND(SUM(is_fraud) * 100.0 / COUNT(*), 2) AS fraud_rate_pct,
    ROUND(SUM(fraud_amount_inr), 2) AS fraud_exposure_inr
FROM fact_transactions
WHERE city <> 'Unknown'
GROUP BY city
ORDER BY fraud_exposure_inr DESC;

-- 6. 24-Hour Late-Night Risk Curve
SELECT
    hour,
    COUNT(*) AS transactions,
    SUM(is_fraud) AS fraud_cases,
    ROUND(SUM(is_fraud) * 100.0 / COUNT(*), 2) AS fraud_rate_pct
FROM fact_transactions
GROUP BY hour
ORDER BY hour;

-- 7. Behavioral Risk Driver Lift Comparison
SELECT 'New Device' AS driver,
       ROUND(AVG(CASE WHEN is_new_device = 1 THEN is_fraud ELSE NULL END) * 100, 2) AS flagged_fraud_pct,
       ROUND(AVG(CASE WHEN is_new_device = 0 THEN is_fraud ELSE NULL END) * 100, 2) AS baseline_fraud_pct
FROM fact_transactions
UNION ALL
SELECT 'International Tx',
       ROUND(AVG(CASE WHEN is_international = 1 THEN is_fraud ELSE NULL END) * 100, 2),
       ROUND(AVG(CASE WHEN is_international = 0 THEN is_fraud ELSE NULL END) * 100, 2)
FROM fact_transactions
UNION ALL
SELECT 'Nighttime (00-04h)',
       ROUND(AVG(CASE WHEN is_night_tx = 1 THEN is_fraud ELSE NULL END) * 100, 2),
       ROUND(AVG(CASE WHEN is_night_tx = 0 THEN is_fraud ELSE NULL END) * 100, 2)
FROM fact_transactions
UNION ALL
SELECT 'High Velocity (4+/hr)',
       ROUND(AVG(CASE WHEN tx_count_1h >= 4 THEN is_fraud ELSE NULL END) * 100, 2),
       ROUND(AVG(CASE WHEN tx_count_1h < 4 THEN is_fraud ELSE NULL END) * 100, 2)
FROM fact_transactions;

-- 8. Alert Operations Triage Breakdown (False Positives vs Blocked Fraud)
SELECT
    status,
    COUNT(*) AS tx_count,
    SUM(is_fraud) AS confirmed_fraud,
    ROUND(SUM(amount_inr), 2) AS total_amount_inr
FROM fact_transactions
GROUP BY status
ORDER BY tx_count DESC;
