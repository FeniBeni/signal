# 007 — Wearable measurements, long-term graphs and alerts

**Status:** accepted · 12/12/2026

- New **Wearables** page (`/wearables`) and an Overview card. Measurements typical of watches, rings and connected cuffs: resting heart rate, HRV, night-time SpO₂, breathing rate, skin temperature change, sleep duration, steps, active minutes, VO₂ max estimate, blood pressure.
- Graphs over 30 days / 3 months / 6 months: daily values, 7-day average, the person's **own usual range** (robust median ± 2 SD of days 8–60 before today) and days outside it highlighted. Thresholds drawn where published (home BP 135/85, SpO₂ 93%).
- **Detection** (`lib/wearables.ts`): sustained shift (≥3 of the last 5 days outside the usual range), combined patterns (resting HR ↑ + HRV ↓ + breathing/temperature ↑ → "body under strain"), repeated low-oxygen nights, irregular-rhythm notifications from the watch, and slow trends over 6 months (BP above home threshold, steps −25%, VO₂ max drop, short sleep).
- **Alerts** appear on the page, in the Overview card and in the notification bell; they can be dismissed. Levels: "Talk to a doctor", "Keep an eye on it", "Worth knowing". Each is descriptive (numbers vs the person's usual), with **possible causes to discuss** (unranked, "not a diagnosis", NHS link — decision 002), who to talk to and general tips. No probabilities or scores.
- Data is **synthetic** (fictional 6-month history with built-in irregularities); device connections are simulated. Real integration would use Apple HealthKit / Google Health Connect / vendor APIs server-side.
- Prototype rules: clinical review needed.
