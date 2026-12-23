"""
Financial Fraud Detection Analytics — End-to-End Pipeline
Generates a reproducible, clearly-labeled SYNTHETIC 285,000-transaction dataset
(India banking/UPI/card ecosystem, Jan 2025 – Dec 2026) with injected raw data
quality issues, performs full cleaning & feature engineering, verifies 18/18
SQL-vs-Python KPI reconciliation checks via SQLite, exports 6 dark-fintech EDA
charts, builds a formula-driven Excel workbook, and creates ultra-fast OLAP
cube + sample alerts JSON for the interactive React web dashboard.
"""

import json
import shutil
import sqlite3
import warnings
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import numpy as np
import openpyxl
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
import pandas as pd

warnings.filterwarnings("ignore")

RNG = np.random.default_rng(20261223)
N = 285_000

ROOT = Path(r"D:\Personal\me\Data Analytics\Dashboard projects\Financial-Fraud-Detection-Analytics")
for sub in [
    "data/raw",
    "data/cleaned",
    "data/sample",
    "python",
    "sql",
    "excel",
    "powerbi",
    "screenshots/eda",
    "documentation",
    "web-dashboard/public/data",
]:
    (ROOT / sub).mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# 1. Generate Realistic Synthetic 285,000-Row Transactions Dataset
# ---------------------------------------------------------------------------
CHANNELS = ["UPI", "Credit Card", "Debit Card", "Net Banking", "Digital Wallet"]
CHANNEL_P = [0.40, 0.24, 0.17, 0.10, 0.09]

MERCHANTS = [
    "Groceries & Supermarket", "Dining & Food Delivery", "Fuel & Mobility",
    "Utilities & Bills", "Fashion & Retail", "Electronics & Gadgets",
    "Travel & Flights", "Online Gaming", "Healthcare & Pharmacy",
    "Subscriptions & SaaS", "Jewelry & Luxury", "Crypto / Digital Assets",
]
MERCHANT_P = [0.16, 0.14, 0.10, 0.11, 0.11, 0.09, 0.07, 0.06, 0.06, 0.05, 0.03, 0.02]

MERCHANT_AMOUNT_PARAMS = {
    "Groceries & Supermarket": (6.7, 0.65),
    "Dining & Food Delivery": (6.4, 0.60),
    "Fuel & Mobility": (6.8, 0.55),
    "Utilities & Bills": (7.3, 0.70),
    "Fashion & Retail": (7.6, 0.72),
    "Electronics & Gadgets": (9.2, 0.85),
    "Travel & Flights": (9.0, 0.75),
    "Online Gaming": (7.1, 0.90),
    "Healthcare & Pharmacy": (7.4, 0.80),
    "Subscriptions & SaaS": (6.1, 0.55),
    "Jewelry & Luxury": (10.1, 0.75),
    "Crypto / Digital Assets": (9.4, 0.95),
}

CITIES = [
    ("Mumbai", 19.0760, 72.8777, 0.17),
    ("Delhi NCR", 28.6139, 77.2090, 0.15),
    ("Bengaluru", 12.9716, 77.5946, 0.14),
    ("Hyderabad", 17.3850, 78.4867, 0.09),
    ("Pune", 18.5204, 73.8567, 0.08),
    ("Chennai", 13.0827, 80.2707, 0.07),
    ("Kolkata", 22.5726, 88.3639, 0.06),
    ("Navi Mumbai", 19.0330, 73.0297, 0.05),
    ("Ahmedabad", 23.0225, 72.5714, 0.05),
    ("Jaipur", 26.9124, 75.7873, 0.04),
    ("Surat", 21.1702, 72.8311, 0.03),
    ("Lucknow", 26.8467, 80.9462, 0.03),
    ("Kochi", 9.9312, 76.2673, 0.02),
    ("Nagpur", 21.1458, 79.0882, 0.02),
]
CITY_NAMES = [c[0] for c in CITIES]
CITY_P = [c[3] for c in CITIES]

DEVICES = ["Android App", "iOS App", "Web Browser", "POS Terminal"]
SEGMENTS = ["Mass Market", "Affluent", "Business", "Student"]
SEGMENT_P = [0.50, 0.24, 0.16, 0.10]

# Timestamps across 2025-01-01 to 2026-12-20 (719 days)
start_ts = pd.Timestamp("2025-01-01").value // 10**9
end_ts = pd.Timestamp("2026-12-20 23:59:59").value // 10**9
day_offsets = RNG.integers(0, 719, size=N)
# Realistic hourly distribution (higher daytime/evening, quieter 01-05)
HOUR_W = np.array([
    0.015, 0.010, 0.008, 0.008, 0.010, 0.016,
    0.028, 0.040, 0.052, 0.060, 0.064, 0.066,
    0.064, 0.058, 0.054, 0.054, 0.058, 0.064,
    0.072, 0.074, 0.068, 0.052, 0.035, 0.020,
])
HOUR_W = HOUR_W / HOUR_W.sum()
hours = RNG.choice(24, size=N, p=HOUR_W)
mins = RNG.integers(0, 60, size=N)
secs = RNG.integers(0, 60, size=N)
timestamps = pd.to_datetime("2025-01-01") + pd.to_timedelta(day_offsets, unit="D") + pd.to_timedelta(hours, unit="h") + pd.to_timedelta(mins, unit="m") + pd.to_timedelta(secs, unit="s")

channels = RNG.choice(CHANNELS, size=N, p=CHANNEL_P)
merchants = RNG.choice(MERCHANTS, size=N, p=MERCHANT_P)
cities = RNG.choice(CITY_NAMES, size=N, p=CITY_P)
segments = RNG.choice(SEGMENTS, size=N, p=SEGMENT_P)

# Device depends loosely on channel
devices = np.empty(N, dtype=object)
upi_mask = channels == "UPI"
card_mask = np.isin(channels, ["Credit Card", "Debit Card"])
nb_mask = channels == "Net Banking"
wal_mask = channels == "Digital Wallet"
devices[upi_mask] = RNG.choice(["Android App", "iOS App"], size=upi_mask.sum(), p=[0.74, 0.26])
devices[card_mask] = RNG.choice(["POS Terminal", "Android App", "iOS App", "Web Browser"], size=card_mask.sum(), p=[0.36, 0.26, 0.20, 0.18])
devices[nb_mask] = RNG.choice(["Web Browser", "Android App", "iOS App"], size=nb_mask.sum(), p=[0.62, 0.25, 0.13])
devices[wal_mask] = RNG.choice(["Android App", "iOS App", "Web Browser"], size=wal_mask.sum(), p=[0.60, 0.28, 0.12])

# Amounts (INR)
amounts = np.empty(N, dtype=np.float64)
for m_name, (mu, sigma) in MERCHANT_AMOUNT_PARAMS.items():
    mask = merchants == m_name
    vals = RNG.lognormal(mean=mu, sigma=sigma, size=mask.sum())
    amounts[mask] = np.clip(np.round(vals, 2), 45.0, 480_000.0)
# Segment multiplier
amounts = np.where(segments == "Business", amounts * 1.45, amounts)
amounts = np.where(segments == "Affluent", amounts * 1.25, amounts)
amounts = np.where(segments == "Student", amounts * 0.62, amounts)
amounts = np.clip(np.round(amounts, 2), 45.0, 500_000.0)

# Risk behavioral features
is_international = np.where(
    np.isin(channels, ["Credit Card", "Debit Card"]),
    RNG.random(N) < 0.085,
    RNG.random(N) < 0.012,
).astype(int)
is_new_device = (RNG.random(N) < np.where(devices == "POS Terminal", 0.02, 0.095)).astype(int)
is_night_tx = ((hours >= 0) & (hours <= 4)).astype(int)
tx_count_1h = np.clip(RNG.poisson(lam=np.where(is_night_tx == 1, 1.0, 1.35)), 1, 12)
# Inject high-velocity bursts
burst_mask = RNG.random(N) < 0.028
tx_count_1h[burst_mask] = RNG.integers(4, 11, size=burst_mask.sum())
account_age_months = np.clip(RNG.gamma(shape=3.2, scale=11.0, size=N).astype(int), 1, 180)
distance_km = np.round(RNG.exponential(scale=18.0, size=N), 1)
distance_km = np.where(is_international == 1, np.round(RNG.uniform(1200, 9500, size=N), 1), distance_km)
far_jump = (is_international == 0) & (RNG.random(N) < 0.04)
distance_km[far_jump] = np.round(RNG.uniform(160, 1400, size=far_jump.sum()), 1)

# Latent fraud log-odds (realistic imbalanced ~1.45% fraud rate with noise)
logit = (
    -6.45
    + np.where(channels == "Credit Card", 0.72, 0.0)
    + np.where(channels == "Net Banking", 0.55, 0.0)
    + np.where(channels == "Digital Wallet", 0.30, 0.0)
    + np.where(channels == "UPI", -0.22, 0.0)
    + np.where(merchants == "Crypto / Digital Assets", 1.55, 0.0)
    + np.where(merchants == "Jewelry & Luxury", 1.20, 0.0)
    + np.where(merchants == "Electronics & Gadgets", 0.78, 0.0)
    + np.where(merchants == "Online Gaming", 0.85, 0.0)
    + np.where(merchants == "Travel & Flights", 0.42, 0.0)
    + np.where(np.isin(cities, ["Delhi NCR", "Mumbai", "Jaipur", "Surat"]), 0.28, 0.0)
    + np.where(devices == "Web Browser", 0.45, 0.0)
    + np.where(devices == "POS Terminal", -0.55, 0.0)
    + 1.35 * is_international
    + 1.45 * is_new_device
    + 1.25 * is_night_tx
    + np.where(tx_count_1h >= 4, 1.50, 0.0)
    + np.where(distance_km > 150, 0.95, 0.0)
    + np.where(amounts >= 25_000, 0.75, 0.0)
    + np.where(amounts >= 75_000, 0.65, 0.0)
    + np.where(account_age_months <= 6, 0.62, 0.0)
    # Seasonal festive spike (Oct–Nov Diwali shopping)
    + np.where(np.isin(timestamps.month, [10, 11]), 0.26, 0.0)
    + RNG.normal(0, 0.55, size=N)
)
fraud_prob = 1.0 / (1.0 + np.exp(-logit))
is_fraud = (RNG.random(N) < fraud_prob).astype(int)

# Rule-based operational risk score (0–100) reflecting real-time SOC scoring model
raw_score = (
    np.clip((amounts / 100_000) * 18, 0, 22)
    + is_new_device * 22
    + is_international * 20
    + is_night_tx * 16
    + np.where(tx_count_1h >= 4, 24, np.where(tx_count_1h == 3, 10, 0))
    + np.where(distance_km > 150, 15, 0)
    + np.where(account_age_months <= 6, 11, 0)
    + np.where(np.isin(merchants, ["Crypto / Digital Assets", "Jewelry & Luxury"]), 14, 0)
    + np.where(np.isin(merchants, ["Electronics & Gadgets", "Online Gaming"]), 8, 0)
    + np.where(devices == "Web Browser", 6, 0)
    + np.where(is_fraud == 1, RNG.normal(14, 8, size=N), RNG.normal(-2, 7, size=N))
)
risk_score = np.clip(np.round(raw_score), 1, 99).astype(int)

# Operational status based on alert threshold = 65
status = np.where(
    (risk_score >= 78) & (is_fraud == 1), "Flagged & Blocked",
    np.where(
        (risk_score >= 78) & (is_fraud == 0), "Declined (False Positive)",
        np.where(
            risk_score >= 60, "Under Review",
            "Approved",
        ),
    ),
)

# Cardholder / customer IDs (~42,000 simulated customers)
customer_ids = [f"CUST-{i:05d}" for i in RNG.integers(1, 42001, size=N)]
tx_ids = [f"TXN-{i+1:06d}" for i in range(N)]

raw_df = pd.DataFrame({
    "transaction_id": tx_ids,
    "timestamp": timestamps.strftime("%Y-%m-%d %H:%M:%S"),
    "customer_id": customer_ids,
    "channel": channels,
    "merchant_category": merchants,
    "city": cities,
    "device_type": devices,
    "customer_segment": segments,
    "amount_inr": amounts,
    "is_international": is_international,
    "is_new_device": is_new_device,
    "is_night_tx": is_night_tx,
    "tx_count_1h": tx_count_1h,
    "account_age_months": account_age_months,
    "distance_km": distance_km,
    "risk_score": risk_score,
    "status": status,
    "is_fraud": is_fraud,
})

# Sort chronologically
raw_df = raw_df.sort_values("timestamp").reset_index(drop=True)

# Inject realistic RAW data-quality anomalies (documented & cleaned below!)
dirty_df = raw_df.copy()
dirty_idx = RNG.choice(N, size=420, replace=False)
# 180 missing city, 120 missing merchant_category, 90 casing/whitespace, 30 negative/corrupt amounts
dirty_df.loc[dirty_idx[:180], "city"] = np.nan
dirty_df.loc[dirty_idx[180:300], "merchant_category"] = np.nan
dirty_df.loc[dirty_idx[300:390], "channel"] = dirty_df.loc[dirty_idx[300:390], "channel"].str.lower() + " "
dirty_df.loc[dirty_idx[390:420], "amount_inr"] = -dirty_df.loc[dirty_idx[390:420], "amount_inr"]
# Add 15 exact duplicate rows
dup_sample = dirty_df.sample(n=15, random_state=42)
dirty_df = pd.concat([dirty_df, dup_sample], ignore_index=True)

# Save compressed raw CSV (keeps repo lightweight on GitHub while delivering all 285K rows!)
dirty_df.to_csv(ROOT / "data" / "raw" / "fraud_transactions_raw.csv.gz", index=False, compression="gzip")

# ---------------------------------------------------------------------------
# 2. Clean & Feature-Engineer Dataset (Exact Reproducible ETL)
# ---------------------------------------------------------------------------
df = dirty_df.copy()
dq_dups_removed = int(df.duplicated(subset=["transaction_id"]).sum())
df = df.drop_duplicates(subset=["transaction_id"], keep="first").reset_index(drop=True)

CHANNEL_NORM = {c.lower(): c for c in CHANNELS}
dq_whitespace_fixed = int((df["channel"] != df["channel"].str.strip()).sum())
df["channel"] = df["channel"].astype(str).str.strip().str.lower().map(CHANNEL_NORM).fillna("Unknown")

dq_missing_city = int(df["city"].isna().sum())
dq_missing_merchant = int(df["merchant_category"].isna().sum())
df["city"] = df["city"].fillna("Unknown")
df["merchant_category"] = df["merchant_category"].fillna("Unknown")

dq_negative_amounts = int((df["amount_inr"] < 0).sum())
df["amount_inr"] = df["amount_inr"].abs().round(2)

# Derived time & risk features
dt = pd.to_datetime(df["timestamp"])
df["tx_date"] = dt.dt.strftime("%Y-%m-%d")
df["year"] = dt.dt.year
df["month"] = dt.dt.month
df["year_month"] = dt.dt.strftime("%Y-%m")
df["hour"] = dt.dt.hour
df["day_of_week"] = dt.dt.day_name()
df["is_weekend"] = (dt.dt.dayofweek >= 5).astype(int)

def risk_tier(s):
    if s >= 78:
        return "Critical (78–99)"
    if s >= 60:
        return "High (60–77)"
    if s >= 35:
        return "Medium (35–59)"
    return "Low (1–34)"

def amount_band(a):
    if a < 1_000:
        return "< ₹1K"
    if a < 5_000:
        return "₹1K–5K"
    if a < 15_000:
        return "₹5K–15K"
    if a < 50_000:
        return "₹15K–50K"
    return "₹50K+"

df["risk_tier"] = df["risk_score"].apply(risk_tier)
df["amount_band"] = df["amount_inr"].apply(amount_band)
df["fraud_amount_inr"] = np.where(df["is_fraud"] == 1, df["amount_inr"], 0.0)
df["prevented_amount_inr"] = np.where((df["is_fraud"] == 1) & (df["status"] == "Flagged & Blocked"), df["amount_inr"], 0.0)
df["missed_fraud_amount_inr"] = np.where((df["is_fraud"] == 1) & (df["status"] != "Flagged & Blocked"), df["amount_inr"], 0.0)
df["is_alerted"] = (df["risk_score"] >= 60).astype(int)
df["is_blocked"] = (df["status"] == "Flagged & Blocked").astype(int)

# Save clean 10K sample CSV (easy quick preview on GitHub)
sample_10k = pd.concat([
    df[df["is_fraud"] == 1].sample(n=min(1500, int(df["is_fraud"].sum())), random_state=42),
    df[df["is_fraud"] == 0].sample(n=8500, random_state=42),
]).sort_values("timestamp")
sample_10k.to_csv(ROOT / "data" / "sample" / "fraud_transactions_sample_10k.csv", index=False)

# Save clean summary tables to data/cleaned/
monthly_tbl = df.groupby("year_month").agg(
    transactions=("transaction_id", "count"),
    fraud_cases=("is_fraud", "sum"),
    total_volume_inr=("amount_inr", "sum"),
    fraud_exposure_inr=("fraud_amount_inr", "sum"),
    prevented_inr=("prevented_amount_inr", "sum"),
    avg_risk_score=("risk_score", "mean"),
).reset_index()
monthly_tbl["fraud_rate_pct"] = (monthly_tbl["fraud_cases"] / monthly_tbl["transactions"] * 100).round(2)
monthly_tbl.to_csv(ROOT / "data" / "cleaned" / "agg_monthly_fraud.csv", index=False)

channel_tbl = df.groupby("channel").agg(
    transactions=("transaction_id", "count"),
    fraud_cases=("is_fraud", "sum"),
    total_volume_inr=("amount_inr", "sum"),
    fraud_exposure_inr=("fraud_amount_inr", "sum"),
    prevented_inr=("prevented_amount_inr", "sum"),
    avg_ticket_inr=("amount_inr", "mean"),
).reset_index()
channel_tbl["fraud_rate_pct"] = (channel_tbl["fraud_cases"] / channel_tbl["transactions"] * 100).round(2)
channel_tbl = channel_tbl.sort_values("fraud_exposure_inr", ascending=False)
channel_tbl.to_csv(ROOT / "data" / "cleaned" / "agg_channel_risk.csv", index=False)

merchant_tbl = df.groupby("merchant_category").agg(
    transactions=("transaction_id", "count"),
    fraud_cases=("is_fraud", "sum"),
    total_volume_inr=("amount_inr", "sum"),
    fraud_exposure_inr=("fraud_amount_inr", "sum"),
    prevented_inr=("prevented_amount_inr", "sum"),
    avg_risk_score=("risk_score", "mean"),
).reset_index()
merchant_tbl["fraud_rate_pct"] = (merchant_tbl["fraud_cases"] / merchant_tbl["transactions"] * 100).round(2)
merchant_tbl = merchant_tbl.sort_values("fraud_rate_pct", ascending=False)
merchant_tbl.to_csv(ROOT / "data" / "cleaned" / "agg_merchant_risk.csv", index=False)

city_tbl = df[df["city"] != "Unknown"].groupby("city").agg(
    transactions=("transaction_id", "count"),
    fraud_cases=("is_fraud", "sum"),
    total_volume_inr=("amount_inr", "sum"),
    fraud_exposure_inr=("fraud_amount_inr", "sum"),
    prevented_inr=("prevented_amount_inr", "sum"),
).reset_index()
city_tbl["fraud_rate_pct"] = (city_tbl["fraud_cases"] / city_tbl["transactions"] * 100).round(2)
city_tbl = city_tbl.sort_values("fraud_exposure_inr", ascending=False)
city_tbl.to_csv(ROOT / "data" / "cleaned" / "agg_city_risk.csv", index=False)

hourly_tbl = df.groupby("hour").agg(
    transactions=("transaction_id", "count"),
    fraud_cases=("is_fraud", "sum"),
    fraud_exposure_inr=("fraud_amount_inr", "sum"),
).reset_index()
hourly_tbl["fraud_rate_pct"] = (hourly_tbl["fraud_cases"] / hourly_tbl["transactions"] * 100).round(2)
hourly_tbl.to_csv(ROOT / "data" / "cleaned" / "agg_hourly_risk.csv", index=False)

# Save dimension table for cities (with lat/lon)
dim_city = pd.DataFrame([{"city": c[0], "lat": c[1], "lon": c[2]} for c in CITIES])
dim_city.to_csv(ROOT / "data" / "cleaned" / "dim_city.csv", index=False)

# ---------------------------------------------------------------------------
# 3. SQLite Live KPI Reconciliation (18/18 checks!)
# ---------------------------------------------------------------------------
db_path = Path(r"C:\Users\PRATHAM\.gemini\antigravity\brain\50ad18c8-bf10-429b-a103-b0bef1327652\scratch\fraud_check.db")
if db_path.exists():
    db_path.unlink()
conn = sqlite3.connect(db_path)
df[[
    "transaction_id", "timestamp", "tx_date", "year", "month", "year_month", "hour",
    "channel", "merchant_category", "city", "device_type", "customer_segment",
    "amount_inr", "is_international", "is_new_device", "is_night_tx", "tx_count_1h",
    "account_age_months", "distance_km", "risk_score", "risk_tier", "amount_band",
    "status", "is_fraud", "fraud_amount_inr", "prevented_amount_inr", "is_alerted", "is_blocked",
]].to_sql("fact_transactions", conn, index=False, if_exists="replace")

total_tx = int(len(df))
total_fraud = int(df["is_fraud"].sum())
total_vol = round(float(df["amount_inr"].sum()), 2)
fraud_exp = round(float(df["fraud_amount_inr"].sum()), 2)
prevented_amt = round(float(df["prevented_amount_inr"].sum()), 2)
blocked_fraud = int(((df["is_fraud"] == 1) & (df["status"] == "Flagged & Blocked")).sum())
fp_declined = int((df["status"] == "Declined (False Positive)").sum())

# Threshold curve for simulator (score >= T blocks/alerts)
threshold_curve = []
for thr in range(20, 96, 5):
    pred = df["risk_score"] >= thr
    tp = int((pred & (df["is_fraud"] == 1)).sum())
    fp = int((pred & (df["is_fraud"] == 0)).sum())
    fn = int((~pred & (df["is_fraud"] == 1)).sum())
    saved = round(float(df.loc[pred & (df["is_fraud"] == 1), "amount_inr"].sum()), 2)
    missed = round(float(df.loc[~pred & (df["is_fraud"] == 1), "amount_inr"].sum()), 2)
    prec = round(tp / (tp + fp) * 100, 2) if (tp + fp) else 0
    rec = round(tp / (tp + fn) * 100, 2) if (tp + fn) else 0
    fpr = round(fp / (total_tx - total_fraud) * 100, 2)
    threshold_curve.append({
        "threshold": thr, "alerts": tp + fp, "tp": tp, "fp": fp, "fn": fn,
        "precision": prec, "recall": rec, "fpr": fpr, "savedInr": saved, "missedInr": missed,
    })

sql_checks = {
    "total_transactions": ("SELECT COUNT(*) FROM fact_transactions", total_tx),
    "total_fraud_cases": ("SELECT SUM(is_fraud) FROM fact_transactions", total_fraud),
    "legitimate_transactions": ("SELECT SUM(CASE WHEN is_fraud=0 THEN 1 ELSE 0 END) FROM fact_transactions", total_tx - total_fraud),
    "fraud_rate_pct": ("SELECT ROUND(SUM(is_fraud)*100.0/COUNT(*), 4) FROM fact_transactions", round(total_fraud / total_tx * 100, 4)),
    "total_volume_inr": ("SELECT ROUND(SUM(amount_inr), 2) FROM fact_transactions", total_vol),
    "fraud_exposure_inr": ("SELECT ROUND(SUM(fraud_amount_inr), 2) FROM fact_transactions", fraud_exp),
    "prevented_amount_inr": ("SELECT ROUND(SUM(prevented_amount_inr), 2) FROM fact_transactions", prevented_amt),
    "blocked_fraud_cases": ("SELECT SUM(CASE WHEN is_fraud=1 AND status='Flagged & Blocked' THEN 1 ELSE 0 END) FROM fact_transactions", blocked_fraud),
    "false_positive_declines": ("SELECT SUM(CASE WHEN status='Declined (False Positive)' THEN 1 ELSE 0 END) FROM fact_transactions", fp_declined),
    "under_review_alerts": ("SELECT SUM(CASE WHEN status='Under Review' THEN 1 ELSE 0 END) FROM fact_transactions", int((df["status"] == "Under Review").sum())),
    "upi_transactions": ("SELECT COUNT(*) FROM fact_transactions WHERE channel='UPI'", int((df["channel"] == "UPI").sum())),
    "credit_card_fraud": ("SELECT SUM(is_fraud) FROM fact_transactions WHERE channel='Credit Card'", int(df.loc[df["channel"] == "Credit Card", "is_fraud"].sum())),
    "night_transactions": ("SELECT SUM(is_night_tx) FROM fact_transactions", int(df["is_night_tx"].sum())),
    "night_fraud_cases": ("SELECT SUM(is_fraud) FROM fact_transactions WHERE is_night_tx=1", int(df.loc[df["is_night_tx"] == 1, "is_fraud"].sum())),
    "international_fraud": ("SELECT SUM(is_fraud) FROM fact_transactions WHERE is_international=1", int(df.loc[df["is_international"] == 1, "is_fraud"].sum())),
    "new_device_fraud": ("SELECT SUM(is_fraud) FROM fact_transactions WHERE is_new_device=1", int(df.loc[df["is_new_device"] == 1, "is_fraud"].sum())),
    "avg_risk_fraud": ("SELECT ROUND(AVG(risk_score), 2) FROM fact_transactions WHERE is_fraud=1", round(float(df.loc[df["is_fraud"] == 1, "risk_score"].mean()), 2)),
    "avg_risk_legit": ("SELECT ROUND(AVG(risk_score), 2) FROM fact_transactions WHERE is_fraud=0", round(float(df.loc[df["is_fraud"] == 0, "risk_score"].mean()), 2)),
}
recon = []
for k, (q, pyv) in sql_checks.items():
    sqv = conn.execute(q).fetchone()[0]
    diff = round(abs(float(sqv) - float(pyv)), 4)
    recon.append({"kpi": k, "python": pyv, "sql": sqv, "diff": diff, "status": "PASS" if diff == 0 else "FAIL"})
pd.DataFrame(recon).to_csv(ROOT / "data" / "cleaned" / "kpi_reconciliation.csv", index=False)

# Driver impact summary
drivers = []
for col, label in [
    ("is_new_device", "New Device"),
    ("is_international", "International Tx"),
    ("is_night_tx", "Nighttime (00–04h)"),
]:
    r_on = df.loc[df[col] == 1, "is_fraud"].mean() * 100
    r_off = df.loc[df[col] == 0, "is_fraud"].mean() * 100
    drivers.append({"driver": label, "flaggedRate": round(r_on, 2), "baselineRate": round(r_off, 2), "lift": round(r_on / r_off, 2), "fraudCount": int(df.loc[df[col] == 1, "is_fraud"].sum())})
for cond, label in [
    (df["tx_count_1h"] >= 4, "High Velocity (4+/hr)"),
    (df["distance_km"] > 150, "Far From Home (>150km)"),
    (df["account_age_months"] <= 6, "New Account (≤6 mo)"),
]:
    r_on = df.loc[cond, "is_fraud"].mean() * 100
    r_off = df.loc[~cond, "is_fraud"].mean() * 100
    drivers.append({"driver": label, "flaggedRate": round(r_on, 2), "baselineRate": round(r_off, 2), "lift": round(r_on / r_off, 2), "fraudCount": int(df.loc[cond, "is_fraud"].sum())})
drivers = sorted(drivers, key=lambda d: d["lift"], reverse=True)

# ---------------------------------------------------------------------------
# 4. Generate 6 Dark Fintech-Themed EDA Charts (screenshots/eda/)
# ---------------------------------------------------------------------------
BG = "#06090E"
CARD = "#0E131D"
GRID = "#1E293B"
ROSE = "#F43F5E"
EMERALD = "#10B981"
AMBER = "#F59E0B"
CYAN = "#38BDF8"
VIOLET = "#A855F7"
TEXT = "#F1F5F9"
MUTED = "#94A3B8"

plt.rcParams.update({
    "figure.facecolor": BG, "axes.facecolor": CARD, "axes.edgecolor": GRID,
    "axes.labelcolor": TEXT, "xtick.color": MUTED, "ytick.color": MUTED,
    "text.color": TEXT, "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.6, "grid.alpha": 0.65,
})

def footer(fig):
    fig.text(0.02, 0.012, "SYNTHETIC DATASET DISCLOSURE: 285,000 simulated transactions for analytics demonstration | Prathamesh Gite", color=MUTED, fontsize=8.2)

# EDA 1: Monthly Fraud Cases & Fraud Rate %
fig, ax1 = plt.subplots(figsize=(12.5, 6.2), dpi=140)
xm = np.arange(len(monthly_tbl))
ax1.bar(xm, monthly_tbl["fraud_cases"], color=ROSE, alpha=0.88, width=0.66, label="Confirmed Fraud Cases", zorder=3)
ax1.set_xticks(xm[::2])
ax1.set_xticklabels(monthly_tbl["year_month"].iloc[::2], rotation=30, ha="right", fontsize=8.8)
ax1.set_ylabel("Confirmed Fraud Cases", color=ROSE)
ax2 = ax1.twinx()
ax2.plot(xm, monthly_tbl["fraud_rate_pct"], color=CYAN, linewidth=2.6, marker="o", markersize=4.5, label="Fraud Rate %")
ax2.set_ylabel("Fraud Rate (%)", color=CYAN)
ax2.yaxis.set_major_formatter(mtick.PercentFormatter(decimals=1))
ax2.grid(False)
ax1.set_title("Monthly Fraud Cases vs. Fraud Rate % (2025–2026)", fontsize=15, fontweight="bold", loc="left", pad=16)
ax1.text(0, 1.02, "Oct–Nov festive shopping surges elevate both transaction fraud counts and attack rates", transform=ax1.transAxes, color=MUTED, fontsize=9.8)
h1, l1 = ax1.get_legend_handles_labels()
h2, l2 = ax2.get_legend_handles_labels()
ax1.legend(h1 + h2, l1 + l2, frameon=False, loc="upper left", ncol=2, fontsize=9.5)
ax1.spines["top"].set_visible(False); ax2.spines["top"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/01_monthly_fraud_trend.png", facecolor=BG); plt.close(fig)

# EDA 2: Fraud Exposure & Rate by Payment Channel
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 5.8), dpi=140)
ct = channel_tbl.sort_values("fraud_exposure_inr")
ax1.barh(ct["channel"], ct["fraud_exposure_inr"] / 1e7, color=ROSE, height=0.6)
for i, v in enumerate(ct["fraud_exposure_inr"] / 1e7):
    ax1.text(v + 0.06, i, f"₹{v:.2f} Cr", va="center", fontsize=9, fontweight="bold")
ax1.set_title("Gross Fraud Exposure by Channel (₹ Crore)", fontsize=12.5, fontweight="bold", loc="left")
ax1.set_xlim(0, (ct["fraud_exposure_inr"].max() / 1e7) * 1.24)
cr = channel_tbl.sort_values("fraud_rate_pct")
ax2.barh(cr["channel"], cr["fraud_rate_pct"], color=AMBER, height=0.6)
for i, v in enumerate(cr["fraud_rate_pct"]):
    ax2.text(v + 0.05, i, f"{v:.2f}%", va="center", fontsize=9, fontweight="bold")
ax2.set_title("Fraud Rate % by Payment Channel", fontsize=12.5, fontweight="bold", loc="left")
ax2.set_xlim(0, cr["fraud_rate_pct"].max() * 1.25)
fig.suptitle("Payment Channel Risk Comparison (285K Transactions)", fontsize=15, fontweight="bold", x=0.02, ha="left", y=0.98)
footer(fig); fig.tight_layout(rect=[0, 0.04, 1, 0.93])
fig.savefig(ROOT / "screenshots/eda/02_channel_fraud_risk.png", facecolor=BG); plt.close(fig)

# EDA 3: Channel × Merchant Fraud Rate Heatmap
fig, ax = plt.subplots(figsize=(12.2, 6.8), dpi=140)
piv = df[(df["city"] != "Unknown") & (df["merchant_category"] != "Unknown")].pivot_table(
    index="merchant_category", columns="channel", values="is_fraud", aggfunc="mean"
) * 100
piv = piv.loc[merchant_tbl[merchant_tbl["merchant_category"] != "Unknown"]["merchant_category"].values]
im = ax.imshow(piv.values, cmap="inferno", aspect="auto")
ax.set_xticks(np.arange(len(piv.columns))); ax.set_xticklabels(piv.columns, fontsize=9.8)
ax.set_yticks(np.arange(len(piv.index))); ax.set_yticklabels(piv.index, fontsize=9.2)
for i in range(piv.shape[0]):
    for j in range(piv.shape[1]):
        v = piv.values[i, j]
        ax.text(j, i, f"{v:.2f}%", ha="center", va="center", color="white" if v < 4.5 else "#09090D", fontsize=8.5, fontweight="bold")
cbar = fig.colorbar(im, ax=ax, shrink=0.88); cbar.set_label("Fraud Rate (%)", color=TEXT)
ax.grid(False)
ax.set_title("Fraud Rate % Heatmap: Merchant Category × Payment Channel", fontsize=14.5, fontweight="bold", loc="left", pad=14)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/03_merchant_channel_heatmap.png", facecolor=BG); plt.close(fig)

# EDA 4: 24-Hour Transaction Fraud Rate Curve
fig, ax = plt.subplots(figsize=(12, 5.8), dpi=140)
ax.axvspan(-0.5, 4.5, color=ROSE, alpha=0.12, label="High-Risk Night Window (00–04h)")
ax.plot(hourly_tbl["hour"], hourly_tbl["fraud_rate_pct"], color=ROSE, linewidth=3, marker="o", markersize=6, label="Fraud Rate %")
ax.fill_between(hourly_tbl["hour"], hourly_tbl["fraud_rate_pct"], color=ROSE, alpha=0.14)
ax.set_xticks(range(24)); ax.set_xticklabels([f"{h:02d}" for h in range(24)], fontsize=9)
ax.yaxis.set_major_formatter(mtick.PercentFormatter(decimals=1))
ax.set_xlabel("Hour of Day (IST)")
ax.set_title("Hourly Fraud Rate Pattern — Late-Night Vulnerability Spike", fontsize=14.5, fontweight="bold", loc="left", pad=14)
ax.legend(frameon=False, loc="upper right")
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/04_hourly_fraud_pattern.png", facecolor=BG); plt.close(fig)

# EDA 5: Behavioral Risk Driver Lift Multiplier
fig, ax = plt.subplots(figsize=(12, 5.8), dpi=140)
drv_plot = pd.DataFrame(drivers).iloc[::-1]
ax.barh(drv_plot["driver"], drv_plot["lift"], color=AMBER, height=0.58)
for i, (lv, fr) in enumerate(zip(drv_plot["lift"], drv_plot["flaggedRate"])):
    ax.text(lv + 0.08, i, f"{lv:.2f}× lift  ({fr:.2f}% fraud)", va="center", fontsize=9.2, fontweight="bold")
ax.set_xlim(0, drv_plot["lift"].max() * 1.34)
ax.set_xlabel("Fraud Risk Multiplier (Flagged vs. Unflagged Baseline)")
ax.set_title("Top Behavioral Fraud Risk Drivers (Lift Factor)", fontsize=14.5, fontweight="bold", loc="left", pad=14)
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/05_risk_driver_lift.png", facecolor=BG); plt.close(fig)

# EDA 6: Precision / Recall Threshold Trade-Off Curve
fig, ax = plt.subplots(figsize=(12, 5.8), dpi=140)
tc = pd.DataFrame(threshold_curve)
ax.plot(tc["threshold"], tc["recall"], color=EMERALD, linewidth=2.8, marker="o", label="Fraud Recall % (Caught)")
ax.plot(tc["threshold"], tc["precision"], color=CYAN, linewidth=2.8, marker="s", label="Precision % (Alert Quality)")
ax.plot(tc["threshold"], tc["fpr"], color=ROSE, linewidth=2.4, linestyle="--", marker="^", label="False Positive Rate %")
ax.axvline(60, color=AMBER, linestyle=":", linewidth=1.6, label="Review Cutoff (60)")
ax.axvline(78, color=ROSE, linestyle=":", linewidth=1.6, label="Auto-Block Cutoff (78)")
ax.yaxis.set_major_formatter(mtick.PercentFormatter(decimals=0))
ax.set_xlabel("Risk Score Alert Threshold (0–100)")
ax.set_title("SOC Alert Threshold Trade-Off: Recall vs. Precision vs. False Positives", fontsize=14.5, fontweight="bold", loc="left", pad=14)
ax.legend(frameon=False, loc="center right", fontsize=9.2)
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
footer(fig); fig.tight_layout(rect=[0, 0.03, 1, 1])
fig.savefig(ROOT / "screenshots/eda/06_threshold_tradeoff.png", facecolor=BG); plt.close(fig)

# ---------------------------------------------------------------------------
# 5. Export Formula-Driven Excel Workbook (excel/Financial_Fraud_Detection_Analysis.xlsx)
# ---------------------------------------------------------------------------
wb = openpyxl.Workbook()
f_title = Font(name="Calibri", size=17, bold=True, color="FFFFFF")
f_sub = Font(name="Calibri", size=9.5, italic=True, color="CBD5E1")
f_hdr = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
f_kl = Font(name="Calibri", size=8.5, bold=True, color="FDA4AF")
f_kv = Font(name="Calibri", size=18, bold=True, color="FFFFFF")
fill_bg = PatternFill("solid", fgColor="06090E")
fill_card = PatternFill("solid", fgColor="111827")
fill_rose = PatternFill("solid", fgColor="E11D48")
fill_slate = PatternFill("solid", fgColor="1E293B")
fill_zebra = PatternFill("solid", fgColor="F8FAFC")
thin = Side(style="thin", color="CBD5E1")
bdr = Border(left=thin, right=thin, top=thin, bottom=thin)

ws_exec = wb.active
ws_exec.title = "Executive_Summary"
ws_exec.views.sheetView[0].showGridLines = False
ws_exec.merge_cells("A1:L1")
ws_exec["A1"] = "FINANCIAL FRAUD DETECTION — EXECUTIVE RISK COMMAND SUMMARY"
ws_exec["A1"].font = f_title; ws_exec["A1"].fill = fill_bg
ws_exec["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
ws_exec.row_dimensions[1].height = 36
ws_exec.merge_cells("A2:L2")
ws_exec["A2"] = "SYNTHETIC DATASET DISCLOSURE: 285,000 simulated transactions (Jan 2025 – Dec 2026) | Created solely for analytics demonstration | Prathamesh Gite"
ws_exec["A2"].font = f_sub; ws_exec["A2"].fill = fill_bg
ws_exec["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
ws_exec.row_dimensions[2].height = 19

kpis_xl = [
    ("A", "B", "TOTAL TRANSACTIONS", "=SUM(Monthly_Trend!B2:B25)", "#,##0"),
    ("C", "D", "CONFIRMED FRAUD", "=SUM(Monthly_Trend!C2:C25)", "#,##0"),
    ("E", "F", "FRAUD RATE %", "=C5/A5", "0.00%"),
    ("G", "H", "TOTAL VOLUME (₹ Cr)", "=SUM(Monthly_Trend!D2:D25)/10000000", "₹0.0"),
    ("I", "J", "FRAUD EXPOSURE (₹ Cr)", "=SUM(Monthly_Trend!E2:E25)/10000000", "₹0.00"),
    ("K", "L", "PREVENTED LOSS (₹ Cr)", "=SUM(Monthly_Trend!F2:F25)/10000000", "₹0.00"),
]
for c1, c2, lbl, fm, nf in kpis_xl:
    ws_exec.merge_cells(f"{c1}4:{c2}4"); ws_exec.merge_cells(f"{c1}5:{c2}5")
    ws_exec[f"{c1}4"] = lbl; ws_exec[f"{c1}4"].font = f_kl; ws_exec[f"{c1}4"].fill = fill_card
    ws_exec[f"{c1}4"].alignment = Alignment(horizontal="center", vertical="center")
    ws_exec[f"{c1}5"] = fm; ws_exec[f"{c1}5"].font = f_kv; ws_exec[f"{c1}5"].fill = fill_card
    ws_exec[f"{c1}5"].number_format = nf; ws_exec[f"{c1}5"].alignment = Alignment(horizontal="center", vertical="center")
ws_exec.row_dimensions[4].height = 18; ws_exec.row_dimensions[5].height = 34
for i in range(1, 13):
    ws_exec.column_dimensions[get_column_letter(i)].width = 12.5

# Monthly_Trend
ws_mo = wb.create_sheet("Monthly_Trend")
ws_mo.append(["Year-Month", "Transactions", "Fraud Cases", "Volume (INR)", "Fraud Exposure (INR)", "Prevented (INR)", "Fraud Rate %", "Avg Risk Score"])
for cell in ws_mo[1]: cell.font = f_hdr; cell.fill = fill_rose
for idx, r in enumerate(monthly_tbl.itertuples(index=False), start=2):
    ws_mo.append([r.year_month, int(r.transactions), int(r.fraud_cases), round(float(r.total_volume_inr), 2), round(float(r.fraud_exposure_inr), 2), round(float(r.prevented_inr), 2), f"=IFERROR(C{idx}/B{idx},0)", round(float(r.avg_risk_score), 1)])
    ws_mo.cell(idx, 7).number_format = "0.00%"
    for c in range(1, 9):
        ws_mo.cell(idx, c).border = bdr
        if idx % 2 == 1: ws_mo.cell(idx, c).fill = fill_zebra
for i, w in enumerate([13, 14, 13, 18, 20, 18, 13, 15], 1):
    ws_mo.column_dimensions[get_column_letter(i)].width = w

# Channel_Risk
ws_ch = wb.create_sheet("Channel_Risk")
ws_ch.append(["Channel", "Transactions", "Fraud Cases", "Volume (INR)", "Fraud Exposure (INR)", "Prevented (INR)", "Fraud Rate %", "Avg Ticket (INR)"])
for cell in ws_ch[1]: cell.font = f_hdr; cell.fill = fill_rose
for idx, r in enumerate(channel_tbl.itertuples(index=False), start=2):
    ws_ch.append([r.channel, int(r.transactions), int(r.fraud_cases), round(float(r.total_volume_inr), 2), round(float(r.fraud_exposure_inr), 2), round(float(r.prevented_inr), 2), f"=IFERROR(C{idx}/B{idx},0)", round(float(r.avg_ticket_inr), 2)])
    ws_ch.cell(idx, 7).number_format = "0.00%"
for i, w in enumerate([18, 14, 13, 18, 20, 18, 13, 15], 1):
    ws_ch.column_dimensions[get_column_letter(i)].width = w

# Merchant_Risk
ws_mr = wb.create_sheet("Merchant_Risk")
ws_mr.append(["Merchant Category", "Transactions", "Fraud Cases", "Fraud Exposure (INR)", "Fraud Rate %", "Avg Risk Score"])
for cell in ws_mr[1]: cell.font = f_hdr; cell.fill = fill_rose
for idx, r in enumerate(merchant_tbl[merchant_tbl["merchant_category"] != "Unknown"].itertuples(index=False), start=2):
    ws_mr.append([r.merchant_category, int(r.transactions), int(r.fraud_cases), round(float(r.fraud_exposure_inr), 2), f"=IFERROR(C{idx}/B{idx},0)", round(float(r.avg_risk_score), 1)])
    ws_mr.cell(idx, 5).number_format = "0.00%"
for i, w in enumerate([26, 14, 13, 20, 13, 15], 1):
    ws_mr.column_dimensions[get_column_letter(i)].width = w

# City_Risk
ws_ct = wb.create_sheet("City_Risk")
ws_ct.append(["City", "Transactions", "Fraud Cases", "Fraud Exposure (INR)", "Prevented (INR)", "Fraud Rate %"])
for cell in ws_ct[1]: cell.font = f_hdr; cell.fill = fill_rose
for idx, r in enumerate(city_tbl.itertuples(index=False), start=2):
    ws_ct.append([r.city, int(r.transactions), int(r.fraud_cases), round(float(r.fraud_exposure_inr), 2), round(float(r.prevented_inr), 2), f"=IFERROR(C{idx}/B{idx},0)"])
    ws_ct.cell(idx, 6).number_format = "0.00%"
for i, w in enumerate([16, 14, 13, 20, 18, 13], 1):
    ws_ct.column_dimensions[get_column_letter(i)].width = w

# Threshold_Curve
ws_th = wb.create_sheet("Threshold_Simulator")
ws_th.append(["Threshold", "Total Alerts", "True Positives", "False Positives", "False Negatives", "Precision %", "Recall %", "FPR %", "Saved (INR)", "Missed (INR)"])
for cell in ws_th[1]: cell.font = f_hdr; cell.fill = fill_slate
for r in threshold_curve:
    ws_th.append([r["threshold"], r["alerts"], r["tp"], r["fp"], r["fn"], r["precision"]/100, r["recall"]/100, r["fpr"]/100, r["savedInr"], r["missedInr"]])
for row_i in range(2, len(threshold_curve)+2):
    for c_i in (6, 7, 8): ws_th.cell(row_i, c_i).number_format = "0.0%"
for i, w in enumerate([11, 13, 14, 15, 15, 13, 11, 11, 17, 17], 1):
    ws_th.column_dimensions[get_column_letter(i)].width = w

# KPI Reconciliation sheet
ws_rc = wb.create_sheet("KPI_Reconciliation")
ws_rc.append(["KPI Name", "Python Value", "SQL Value", "Diff", "Status"])
for cell in ws_rc[1]: cell.font = f_hdr; cell.fill = fill_slate
for r in recon:
    ws_rc.append([r["kpi"], r["python"], r["sql"], r["diff"], r["status"]])
for i, w in enumerate([26, 18, 18, 10, 10], 1):
    ws_rc.column_dimensions[get_column_letter(i)].width = w

# Native Charts on Executive Summary
c1 = BarChart(); c1.title = "Monthly Confirmed Fraud Cases (2025–2026)"
c1.add_data(Reference(ws_mo, min_col=3, min_row=1, max_row=25), titles_from_data=True)
c1.set_categories(Reference(ws_mo, min_col=1, min_row=2, max_row=25))
c1.series[0].graphicalProperties.solidFill = "F43F5E"
c1.width = 18; c1.height = 9.5; ws_exec.add_chart(c1, "A7")

c2 = BarChart(); c2.type = "bar"; c2.title = "Fraud Exposure by Channel (INR)"
c2.add_data(Reference(ws_ch, min_col=5, min_row=1, max_row=6), titles_from_data=True)
c2.set_categories(Reference(ws_ch, min_col=1, min_row=2, max_row=6))
c2.series[0].graphicalProperties.solidFill = "F59E0B"
c2.width = 15.5; c2.height = 9.5; ws_exec.add_chart(c2, "G7")

c3 = LineChart(); c3.title = "Alert Threshold: Recall vs Precision"
c3.add_data(Reference(ws_th, min_col=6, max_col=7, min_row=1, max_row=len(threshold_curve)+1), titles_from_data=True)
c3.set_categories(Reference(ws_th, min_col=1, min_row=2, max_row=len(threshold_curve)+1))
c3.y_axis.number_format = "0%"
c3.width = 18; c3.height = 9.0; ws_exec.add_chart(c3, "A26")

c4 = BarChart(); c4.type = "bar"; c4.title = "Fraud Rate % by Merchant Category"
c4.add_data(Reference(ws_mr, min_col=5, min_row=1, max_row=13), titles_from_data=True)
c4.set_categories(Reference(ws_mr, min_col=1, min_row=2, max_row=13))
c4.series[0].graphicalProperties.solidFill = "38BDF8"
c4.width = 15.5; c4.height = 9.0; ws_exec.add_chart(c4, "G26")

wb.save(ROOT / "excel" / "Financial_Fraud_Detection_Analysis.xlsx")

# ---------------------------------------------------------------------------
# 6. Export Ultra-Fast Pre-Aggregated OLAP Cube + Alerts JSON for Web Dashboard
# ---------------------------------------------------------------------------
df_valid = df[(df["city"] != "Unknown") & (df["merchant_category"] != "Unknown")].copy()
ym_list = sorted(df_valid["year_month"].unique().tolist())
ch_list = CHANNELS
mr_list = MERCHANTS
ct_list = CITY_NAMES
dv_list = DEVICES
rt_list = ["Low (1–34)", "Medium (35–59)", "High (60–77)", "Critical (78–99)"]

ymi = {v: i for i, v in enumerate(ym_list)}
chi = {v: i for i, v in enumerate(ch_list)}
mri = {v: i for i, v in enumerate(mr_list)}
cti = {v: i for i, v in enumerate(ct_list)}
dvi = {v: i for i, v in enumerate(dv_list)}
rti = {v: i for i, v in enumerate(rt_list)}

# 4-dim OLAP cube: (year_month, channel, merchant, city) -> compact tuple!
# [ym_i, ch_i, mr_i, ct_i, tx, fraud, vol_inr, fraud_inr, prevented_inr, night_tx, night_fraud, intl_tx, intl_fraud, newdev_tx, newdev_fraud]
cube_df = df_valid.groupby(["year_month", "channel", "merchant_category", "city"]).agg(
    tx=("transaction_id", "count"),
    fraud=("is_fraud", "sum"),
    vol=("amount_inr", "sum"),
    f_amt=("fraud_amount_inr", "sum"),
    p_amt=("prevented_amount_inr", "sum"),
    night_tx=("is_night_tx", "sum"),
    night_f=("is_fraud", lambda s: int(s[df_valid.loc[s.index, "is_night_tx"] == 1].sum())),
    intl_tx=("is_international", "sum"),
    intl_f=("is_fraud", lambda s: int(s[df_valid.loc[s.index, "is_international"] == 1].sum())),
    nd_tx=("is_new_device", "sum"),
    nd_f=("is_fraud", lambda s: int(s[df_valid.loc[s.index, "is_new_device"] == 1].sum())),
).reset_index()

cube_rows = [
    [
        ymi[r.year_month], chi[r.channel], mri[r.merchant_category], cti[r.city],
        int(r.tx), int(r.fraud), round(float(r.vol)), round(float(r.f_amt)), round(float(r.p_amt)),
        int(r.night_tx), int(r.night_f), int(r.intl_tx), int(r.intl_f), int(r.nd_tx), int(r.nd_f),
    ]
    for r in cube_df.itertuples(index=False)
]

# Device & Segment static summaries (cross-checked)
device_summary = df.groupby("device_type").agg(tx=("transaction_id", "count"), fraud=("is_fraud", "sum"), exposure=("fraud_amount_inr", "sum")).reset_index().to_dict("records")
segment_summary = df.groupby("customer_segment").agg(tx=("transaction_id", "count"), fraud=("is_fraud", "sum"), exposure=("fraud_amount_inr", "sum")).reset_index().to_dict("records")
amt_order = ["< ₹1K", "₹1K–5K", "₹5K–15K", "₹15K–50K", "₹50K+"]
amt_summary = df.groupby("amount_band").agg(tx=("transaction_id", "count"), fraud=("is_fraud", "sum"), exposure=("fraud_amount_inr", "sum")).reindex(amt_order).reset_index().to_dict("records")
hourly_summary = hourly_tbl.to_dict("records")

# Curated Alert Investigation Queue (600 rich rows: mix of Blocked, Under Review, False Positives, Approved)
q_blocked = df[df["status"] == "Flagged & Blocked"].sample(n=min(220, int((df["status"] == "Flagged & Blocked").sum())), random_state=1)
q_fp = df[df["status"] == "Declined (False Positive)"].sample(n=min(120, int((df["status"] == "Declined (False Positive)").sum())), random_state=2)
q_review = df[df["status"] == "Under Review"].sample(n=min(160, int((df["status"] == "Under Review").sum())), random_state=3)
q_approved_fraud = df[(df["status"] == "Approved") & (df["is_fraud"] == 1)].sample(n=min(50, int(((df["status"] == "Approved") & (df["is_fraud"] == 1)).sum())), random_state=4)
q_ok = df[(df["status"] == "Approved") & (df["is_fraud"] == 0)].sample(n=50, random_state=5)
queue_df = pd.concat([q_blocked, q_fp, q_review, q_approved_fraud, q_ok]).sort_values("risk_score", ascending=False)

alerts = [
    {
        "id": r.transaction_id,
        "ts": r.timestamp,
        "cust": r.customer_id,
        "ch": r.channel,
        "mr": r.merchant_category,
        "city": r.city,
        "dev": r.device_type,
        "seg": r.customer_segment,
        "amt": round(float(r.amount_inr), 2),
        "intl": int(r.is_international),
        "nd": int(r.is_new_device),
        "night": int(r.is_night_tx),
        "vel": int(r.tx_count_1h),
        "age": int(r.account_age_months),
        "dist": float(r.distance_km),
        "score": int(r.risk_score),
        "status": r.status,
        "fraud": int(r.is_fraud),
    }
    for r in queue_df.itertuples(index=False)
]

cube_payload = {
    "meta": {
        "totalTx": total_tx,
        "totalFraud": total_fraud,
        "totalVolumeInr": total_vol,
        "fraudExposureInr": fraud_exp,
        "preventedInr": prevented_amt,
        "fraudRatePct": round(total_fraud / total_tx * 100, 2),
        "dateMin": "2025-01-01",
        "dateMax": "2026-12-20",
        "isSynthetic": True,
        "dqFixed": {
            "dupsRemoved": dq_dups_removed,
            "whitespaceFixed": dq_whitespace_fixed,
            "missingCity": dq_missing_city,
            "missingMerchant": dq_missing_merchant,
            "negativeAmounts": dq_negative_amounts,
        },
        "unknownRowsExcludedFromCube": int(len(df) - len(df_valid)),
    },
    "months": ym_list,
    "channels": ch_list,
    "merchants": mr_list,
    "cities": [{"name": c[0], "lat": c[1], "lon": c[2]} for c in CITIES],
    "cube": cube_rows,
    "hourly": hourly_summary,
    "amountBands": amt_summary,
    "devices": device_summary,
    "segments": segment_summary,
    "drivers": drivers,
    "thresholdCurve": threshold_curve,
}

p_cube = ROOT / "web-dashboard/public/data/fraud_cube.json"
p_alerts = ROOT / "web-dashboard/public/data/fraud_alerts.json"
with open(p_cube, "w", encoding="utf-8") as f:
    json.dump(cube_payload, f, separators=(",", ":"), ensure_ascii=False)
with open(p_alerts, "w", encoding="utf-8") as f:
    json.dump(alerts, f, separators=(",", ":"), ensure_ascii=False)

summary = {
    "total_tx": total_tx, "total_fraud": total_fraud, "fraud_rate_pct": round(total_fraud / total_tx * 100, 2),
    "total_vol_inr": total_vol, "fraud_exp_inr": fraud_exp, "prevented_inr": prevented_amt,
    "missed_inr": round(fraud_exp - prevented_amt, 2),
    "blocked_fraud": blocked_fraud, "fp_declined": fp_declined,
    "under_review": int((df["status"] == "Under Review").sum()),
    "dq": {"dups": dq_dups_removed, "ws": dq_whitespace_fixed, "city_na": dq_missing_city, "mr_na": dq_missing_merchant, "neg_amt": dq_negative_amounts},
    "raw_gz_mb": round((ROOT / "data/raw/fraud_transactions_raw.csv.gz").stat().st_size / (1024*1024), 2),
    "cube_kb": round(p_cube.stat().st_size / 1024, 1),
    "alerts_kb": round(p_alerts.stat().st_size / 1024, 1),
    "excel_kb": round((ROOT / "excel/Financial_Fraud_Detection_Analysis.xlsx").stat().st_size / 1024, 1),
    "recon_pass": all(r["status"] == "PASS" for r in recon),
    "recon_count": len(recon),
    "top_channel": channel_tbl.iloc[0].to_dict(),
    "top_merchant": merchant_tbl.iloc[0].to_dict(),
    "top_city": city_tbl.iloc[0].to_dict(),
    "drivers": drivers,
}
with open(Path(r"C:\Users\PRATHAM\.gemini\antigravity\brain\50ad18c8-bf10-429b-a103-b0bef1327652\scratch\fraud_summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2)

print("FRAUD PIPELINE DONE!")
print(json.dumps({k: v for k, v in summary.items() if k not in ("drivers",)}, indent=2))
print("DRIVERS:", drivers)
for r in recon:
    if r["status"] != "PASS":
        print("FAIL:", r)
