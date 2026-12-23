# Business Insights & Risk Strategy Summary

1. **Class Imbalance & Financial Exposure:** Out of **`285,000` transactions (`₹140.48 Cr`)**, **`2,979` (`1.05%`)** are confirmed fraud totaling **`₹3.52 Cr`** in gross exposure. Auto-blocking at risk score **`≥ 78`** prevented **`₹67.66 Lakhs` (`19.2%` of loss value)** with only **`136` false positives** — demonstrating why high thresholds leave substantial money exposed unless paired with a secondary review queue (`60–77`).
2. **Channel Risk Asymmetry:** **`Credit Card`** drives the highest fraud loss (**`₹1.29 Cr`**, **`1.77%`** rate), whereas **`UPI`** handles the highest volume (`40%` of tx) at a lower baseline fraud rate.
3. **High-Risk Merchant Verticals:** **`Crypto / Digital Assets`** leads fraud rate at **`3.74%`** (`₹56.08 L` exposure), followed by Luxury Jewelry, Online Gaming, and Electronics.
4. **Geographic Concentration:** **`Mumbai`** leads exposure (**`₹68.94 L`**, `576` fraud cases, `1.19%` rate), alongside Delhi NCR and Bengaluru due to transaction scale.
5. **Top Behavioral Risk Multipliers (Lift Factor):**
   - **International Tx:** **`8.75×`** higher fraud odds (`6.89%` vs. `0.79%`)
   - **Distance > 150 km:** **`5.99×`** (`4.47%` vs. `0.75%`)
   - **New Device:** **`3.67×`** (`3.13%` vs. `0.85%`)
   - **High Velocity (4+/hr):** **`3.64×`** (`3.19%` vs. `0.88%`)
   - **Nighttime (00–04h IST):** **`2.81×`** (`2.70%` vs. `0.96%`)

## Actionable Recommendations
- **Step-up 3DS / Biometric OTP** whenever `is_international = 1` or `is_new_device = 1` intersects with high-risk categories (`Crypto`, `Jewelry`, `Electronics`).
- **Dynamic Velocity Throttling:** Trigger soft-challenge review after `3+` transactions within 1 hour during `00:00–04:59 IST`.
- **Recalibrate Auto-Block Threshold:** Use the interactive **Alert Threshold Simulator** (`Patterns & Simulator` tab) to weigh lowering the manual-review cutoff from `60 → 50` for `₹15K+` tickets while keeping low-value friction minimal.
