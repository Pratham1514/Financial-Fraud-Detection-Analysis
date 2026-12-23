# Web Dashboard User & Deployment Guide

## Run Locally
```bash
cd web-dashboard
npm install
npm run dev
```

## Deploy FREE to Vercel (2 Minutes)
1. Push this repository to GitHub (`https://github.com/Pratham1514/Financial-Fraud-Detection-Analysis`).
2. Visit [vercel.com](https://vercel.com) → **Add New → Project** → import repo.
3. Set **Root Directory** to **`web-dashboard`** (Framework Preset: **`Vite`**).
4. Click **Deploy**!

## Views
1. **Risk Command Center:** 6 KPI cards, Monthly dual-axis fraud trend, interactive **India City Risk Bubble Map** (14 metros), Channel Exposure chart, and **Merchant × Channel Risk Matrix Heatmap**.
2. **Patterns & Simulator:** Live **Alert Threshold Simulator Slider (20–95)** dynamically recomputing Recall %, Precision %, False Positive %, Saved vs. Missed INR; 24-Hour Fraud Curve; Behavioral Lift Multiplier; Ticket Size, Device & Segment risk splits.
3. **Alert Triage Queue:** Searchable/filterable table of 600 curated transactions with **click-to-open Case Investigation Modal** displaying exact rule-engine risk factor bars.
