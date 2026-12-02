# Feature 05 — Lawmaker Regional Policy Insights Dashboard

Hey people! Now we're onto the policy & decision-maker workspace: the **Policy Insights** side of `feature/pdf-extractor-and-insights` (upgraded with Per-10M Population metrics & IPC ↔ BNS 2023 breakdowns in `feature/heatmap-percapita-bns-and-cluster-viz`)!

Maps and ML charts are super cool for engineers and data scientists, right? But imagine a Member of Parliament, state home-department official, or legal researcher opening this app and asking: *"Okay, great — what are the top crime pressure points across India, which states have the highest rate per 10 million people, which IPC/BNS sections are driving the docket, and how have cases trended from 1980 to 2025?"*

That's what `PolicyInsights.tsx` answers on a single, crisp executive screen!

---

## What Problem Does This Feature Solve?

1. **Raw Count vs Per-10M Population Lens:** Lets policymakers flip the State Burden chart between **Raw Case Count** and **Per 10M Population** in one click — exposing high per-capita judicial load in smaller states/UTs that raw counts hide!
2. **IPC → BNS 2023 Statutory Readiness:** Shows the most frequently litigated IPC sections right alongside their new **Bharatiya Nyaya Sanhita (BNS, 2023)** equivalents so legal teams transitioning to BNS immediately see which provisions carry the heaviest case volume.
3. **Multi-Decade & Regional Briefs:** Combines a 1980–2025 historical volume chart, Supreme Court vs High Court corpus breakdown, top crime distribution, and auto-generated regional policy briefs summarizing dominant offence clusters!

---

## File-by-File Breakdown

- **`src/components/PolicyInsights.tsx`**
  - Fetches `GET /api/analytics/insights` (with optional court hierarchy filter: `All Courts`, `Supreme Court`, `High Court`).
  - **Executive KPI Strip:** Total analyzed judgments, geocoded coverage %, active states/UTs covered (36/36), and top dominant offence category.
  - **State Case Burden Chart (`Recharts` BarChart):** Interactive toggle between `Raw Count` and `Per 10M Pop.` showing the highest-volume / highest-rate states cleanly.
  - **Top Crime Categories & IPC + BNS 2023 Statutory Chart:** Horizontal bar charts pairing each top IPC section (e.g. `IPC 302`, `IPC 420`, `IPC 307`) with its BNS 2023 equivalent (`BNS 103`, `BNS 318(4)`, `BNS 109`).
  - **1980–2025 Historical Trend (`AreaChart`):** Visualizes long-term judicial volume across decades.
  - **Regional Legislative Brief Cards:** Plain-English regional summaries highlighting dominant crimes, top affected states, and key statutory priorities for lawmakers.

---

## Real Issues We Hit (and How We Tackled Them!)

### 1. Recharts Tooltip & Axis Readability in Dark Mode
- **What went wrong:** Default Recharts tooltips render bright white boxes with pale text that clashed with our dark slate/indigo theme, and long state or crime names clipped on horizontal bar charts.
- **How we tackled it:** Styled custom dark glassmorphic tooltip containers, increased Y-axis label widths with smart label truncation, and added explicit units (`cases` vs `cases / 10M pop.`) so every chart reads cleanly at any screen width!

### 2. Keeping Insights Fast Across 32,910 Live Cloud Rows
- **What went wrong:** Computing all state counts, per-10M rates, top crimes, IPC+BNS frequencies, and yearly trends client-side would require downloading all 32,910 rows!
- **How we tackled it:** All heavy aggregations happen server-side in SQL inside `Legal_Backend/app/routers/analytics.py`, returning one compact JSON summary (`~15 KB`) that `PolicyInsights.tsx` renders almost instantaneously!
