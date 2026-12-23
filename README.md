# Financial Fraud Detection & Risk Command Center

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![SQL](https://img.shields.io/badge/SQL-MySQL%208.0-4479A1?logo=mysql&logoColor=white)
![Power BI](https://img.shields.io/badge/Power%20BI-DAX%20%26%20Theme-F2C811?logo=powerbi&logoColor=black)
![Excel](https://img.shields.io/badge/Excel-Formulas%20%26%20Charts-217346?logo=microsoftexcel&logoColor=white)
![React](https://img.shields.io/badge/Web%20Dashboard-React%20%2B%20Vite%20%2B%20Recharts-F43F5E?logo=react&logoColor=white)

An end-to-end **Fintech Fraud Analytics & Interactive Risk Command Center** analyzing **285,000 transactions (`₹140.48 Crore` volume)** across India's UPI, Card, Net Banking, and Wallet ecosystem (`Jan 2025 – Dec 2026`). Includes a reproducible synthetic data generator, raw ETL cleaning, **18/18 SQL-vs-Python reconciliation checks (`0.0000` diff)**, a **7-sheet formula-driven Excel workbook**, **Power BI theme & DAX guide**, **6 dark-fintech EDA charts**, and a **custom React + Recharts interactive web dashboard** with an **official high-res 36-state India Hotspot Map** (`@svg-maps/india`), **Merchant × Channel Heatmap**, **Live Alert Threshold Simulator**, and **Case Investigation Modal**.

> **Synthetic Dataset Disclosure:** This portfolio project uses a **synthetic practice dataset** created solely for analytics demonstration. All `285,000` transactions, customer accounts, merchants, risk scores, financial losses, and fraud labels are simulated and do not represent any real bank, fintech company, or individual.

---

## Interactive Web Dashboard Previews

| Risk Command Center (India Map & Heatmap) | Patterns & Threshold Simulator | Alert Triage Queue |
|---|---|---|
| ![Risk Command Center](screenshots/web_01_command_center.png) | ![Patterns & Simulator](screenshots/web_02_patterns_simulator.png) | ![Alert Queue](screenshots/web_03_alert_queue.png) |

---

## Headline KPIs (Reconciled Python = SQL, `0.0000` Diff)

| KPI | Value | Context |
|---|---|---|
| **Total Transactions** | **285,000** | `₹140.48 Cr` total volume (Jan 2025 – Dec 2026) |
| **Confirmed Fraud** | **2,979 (1.05%)** | Realistic imbalanced fraud rate |
| **Gross Fraud Exposure** | **₹3.52 Cr** | Total confirmed fraud transaction value |
| **Auto-Blocked / Saved** | **₹67.66 L (19.2%)** | Score `≥ 78` · `294` fraud caught, `136` false positives |
| **Highest-Risk Channel** | **Credit Card** | `1.77%` fraud rate · `₹1.29 Cr` exposure |
| **Highest-Risk Merchant** | **Crypto / Digital Assets** | `3.74%` fraud rate · `₹56.08 L` exposure |
| **Top Exposure City** | **Mumbai** | `48,605` tx · `576` fraud · `₹68.94 L` exposure |
| **Top Behavioral Lift** | **International Tx (8.75×)** | Followed by `>150km` (`5.99×`) & New Device (`3.67×`) |

---

## EDA Charts (`screenshots/eda/`)

| Monthly Fraud Trend | Channel Risk Breakdown |
|---|---|
| ![Monthly Trend](screenshots/eda/01_monthly_fraud_trend.png) | ![Channel Risk](screenshots/eda/02_channel_fraud_risk.png) |

| Merchant × Channel Heatmap | Hourly Risk Curve |
|---|---|
| ![Heatmap](screenshots/eda/03_merchant_channel_heatmap.png) | ![Hourly Curve](screenshots/eda/04_hourly_fraud_pattern.png) |

| Behavioral Risk Lift | Threshold Trade-Off Curve |
|---|---|
| ![Driver Lift](screenshots/eda/05_risk_driver_lift.png) | ![Threshold Curve](screenshots/eda/06_threshold_tradeoff.png) |

---

## Repository Structure

```text
Financial-Fraud-Detection-Analysis/
├── data/
│   ├── raw/                  # Compressed full 285,015 raw rows (fraud_transactions_raw.csv.gz, 7.6 MB)
│   ├── sample/               # Quick-preview 10,000-row cleaned CSV sample
│   └── cleaned/              # Aggregated dimension/fact tables + 18-KPI reconciliation CSV
├── python/                   # Reproducible generator + cleaning & EDA notebooks
├── sql/                      # MySQL 8.0 DDL, 8 business queries & 18-KPI reconciliation
├── excel/                    # Formula-driven 7-sheet workbook + 4 native charts (.xlsx)
├── powerbi/                  # Fintech SOC dark theme JSON + DAX build guide
├── web-dashboard/            # React + Vite + Tailwind + Recharts + @svg-maps/india app
├── screenshots/              # Live dashboard + 6 dark-fintech EDA PNG exports
└── documentation/            # Data dictionary, validation report, insights & deploy guide
```

---

## Quick Start
```bash
# Run the interactive web dashboard
cd web-dashboard
npm install
npm run dev

# Or regenerate the entire 285K dataset + Excel + SQL audits + charts from scratch
python python/generate_synthetic_data.py
```

---

## Author
**Prathamesh Gite** — Data Analyst | Software Engineer @ Lionbridge Technologies  
Portfolio: [prathameshgite-da.vercel.app](https://prathameshgite-da.vercel.app) · GitHub: [@Pratham1514](https://github.com/Pratham1514) · LinkedIn: [Prathamesh Gite](https://www.linkedin.com/in/prathamesh-gite-927949383/)
