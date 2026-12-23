-- ============================================================================
-- Financial Fraud Detection Analytics | 01_schema_and_validation.sql
-- Dialect: MySQL 8.0+ (Synthetic 285,000-transaction dataset)
-- Author: Prathamesh Gite
-- ============================================================================

CREATE DATABASE IF NOT EXISTS fraud_analytics;
USE fraud_analytics;

CREATE TABLE IF NOT EXISTS dim_city (
    city  VARCHAR(60) PRIMARY KEY,
    lat   DECIMAL(8,4) NOT NULL,
    lon   DECIMAL(8,4) NOT NULL
);

CREATE TABLE IF NOT EXISTS fact_transactions (
    transaction_id       VARCHAR(16)    PRIMARY KEY,
    timestamp            DATETIME       NOT NULL,
    tx_date              DATE           NOT NULL,
    year                 INT            NOT NULL,
    month                INT            NOT NULL,
    year_month           CHAR(7)        NOT NULL,
    hour                 TINYINT        NOT NULL,
    customer_id          VARCHAR(16)    NOT NULL,
    channel              VARCHAR(30)    NOT NULL,
    merchant_category    VARCHAR(40)    NOT NULL,
    city                 VARCHAR(60)    NOT NULL,
    device_type          VARCHAR(30)    NOT NULL,
    customer_segment     VARCHAR(30)    NOT NULL,
    amount_inr           DECIMAL(12,2)  NOT NULL,
    is_international     TINYINT(1)     NOT NULL,
    is_new_device        TINYINT(1)     NOT NULL,
    is_night_tx          TINYINT(1)     NOT NULL,
    tx_count_1h          INT            NOT NULL,
    account_age_months   INT            NOT NULL,
    distance_km          DECIMAL(8,1)   NOT NULL,
    risk_score           TINYINT        NOT NULL,
    risk_tier            VARCHAR(20)    NOT NULL,
    amount_band          VARCHAR(20)    NOT NULL,
    status               VARCHAR(35)    NOT NULL,
    is_fraud             TINYINT(1)     NOT NULL,
    fraud_amount_inr     DECIMAL(12,2)  NOT NULL,
    prevented_amount_inr DECIMAL(12,2)  NOT NULL,
    is_alerted           TINYINT(1)     NOT NULL,
    is_blocked           TINYINT(1)     NOT NULL
);

-- ============================================================================
-- Data Quality & Integrity Checks
-- ============================================================================

-- 1. Uniqueness & row count (expected: 285,000 rows, 0 duplicates after ETL)
SELECT COUNT(*) AS total_rows,
       COUNT(DISTINCT transaction_id) AS distinct_tx,
       COUNT(*) - COUNT(DISTINCT transaction_id) AS duplicates
FROM fact_transactions;

-- 2. Amount sign & range audit (expected: 0 negative amounts after ETL)
SELECT SUM(CASE WHEN amount_inr <= 0 THEN 1 ELSE 0 END) AS non_positive_amounts,
       MIN(amount_inr) AS min_inr,
       MAX(amount_inr) AS max_inr
FROM fact_transactions;

-- 3. Unknown category / city standardization audit
SELECT SUM(CASE WHEN city = 'Unknown' THEN 1 ELSE 0 END) AS unknown_city_rows,
       SUM(CASE WHEN merchant_category = 'Unknown' THEN 1 ELSE 0 END) AS unknown_merchant_rows
FROM fact_transactions;
