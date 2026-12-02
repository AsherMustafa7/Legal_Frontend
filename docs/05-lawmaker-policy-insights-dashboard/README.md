# Feature 05 — Lawmaker Regional Policy Insights Dashboard

Hey people! Now we're onto the "so what does all this data actually mean for policy?" workspace: **`PolicyInsights.tsx`** (built in `feature/pdf-extractor-and-insights` and upgraded with **Per-10M Population** normalization and **IPC ↔ BNS 2023** statutory breakdowns in `feature/heatmap-percapita-bns-and-cluster-viz`)!

Think about this: engineers love looking at GeoJSON maps and Silhouette scores, right? But when a lawmaker, home-department official, or legal policy researcher opens NyayaGeo, they're asking four super practical questions:
1. *"Which Indian states carry the heaviest judicial crime burden — both in raw total cases AND adjusted per 10 million residents?"*
2. *"Which crime categories dominate our courts right now (overall, or inside my specific state)?"*
3. *"Which legacy IPC sections are cited most often — and what are their new **Bharatiya Nyaya Sanhita (BNS, 2023)** equivalents?"*
4. *"How has case volume evolved from 1980 to 2025 across Supreme Court vs High Courts?"*

`PolicyInsights.tsx` answers all four on one clean, filterable executive dashboard!

---

## How the Dashboard Stays Snappy Across 32,910 Cases

Instead of downloading 32,910 judgment rows into the browser and crunching JavaScript loops on your laptop:
- Changing either filter (**Court Level**: `All Court Levels` / `Supreme Court Only` / `High Courts Only`, or **State**: `All India (36 States & UTs)` / any single state) triggers ONE lightweight SQL-aggregated call: `api.getRegionalInsights(courtLevel, selectedState)`.
- The backend crunches all 32,910 rows in SQL and returns a compact `~15 KB` `RegionalInsightsResponse` JSON payload.
- Just like `ClusteringLab.tsx`, the `useEffect` hook uses a `let cancelled = false` guard (lines 36–51 of `PolicyInsights.tsx`) so rapidly switching states never suffers out-of-order stale UI overwrites!

---

## Deep File-by-File Walkthrough

### `src/components/PolicyInsights.tsx` (~418 lines)
Let's walk through each visual section of the component:

1. **Header & Interactive Filter Controls:**
   - **Court Level Selector (`courtLevel`):** Filter the entire policy dashboard down to `All Court Levels`, `Supreme Court Only`, or `High Courts Only`.
   - **State / UT Selector (`selectedState`):** Populated directly from `filtersMeta.states` (all 36 Indian states & UTs) so a state legislator can instantly zoom the entire policy report onto just Uttar Pradesh, Maharashtra, Kerala, Tripura, etc.!
2. **Executive KPI Strip:**
   - Displays total matching judgments, geocoded resolution coverage %, active states/UTs represented, and the #1 dominant crime category in the active slice.
3. **State Judicial Burden Chart (`Recharts` `BarChart`) with `Raw Count` vs `Per 10M Pop.` Toggle:**
   - Controlled by local state `stateMetric: 'raw' | 'per_capita'` — flipping the toggle re-sorts and re-renders the bar chart immediately in memory (zero extra network call!) between total judgments and **cases per 10 million residents**!
4. **Top Crime Categories & IPC ↔ BNS 2023 Statutory Frequency Charts:**
   - Horizontal `BarChart` of the highest-volume crime categories colored consistently using each category's canonical hex color from the backend taxonomy.
   - Top **IPC Sections + BNS 2023 Crosswalk** panel pairing each high-frequency IPC section (e.g., `IPC 302`, `IPC 420`, `IPC 307`, `IPC 376`) directly with its new **BNS 2023** equivalent (`BNS 103`, `BNS 318(4)`, `BNS 109`, `BNS 64`) and offence description!
5. **1980–2025 Multi-Decade Judicial Trend (`Recharts` `AreaChart`):**
   - Plots historical Supreme Court vs High Court volume year by year across four decades with gradient dark-theme fills and smooth interactive hover tooltips.
6. **Auto-Generated Regional Legislative Brief Cards:**
   - Translates raw numbers into scannable plain-English cards highlighting each region's top offence concentrations, court split, and statutory focus areas for targeted reform!

---

## Real Issues We Hit (and How We Tackled Them!)

### Bug 1: Dark-Mode Readability & Long Label Clipping in Recharts
- **What went wrong:** Default Recharts tooltips render stark white boxes with low-contrast text on dark themes, and long state/crime names like `"Dadra and Nagar Haveli and Daman and Diu"` or `"Culpable Homicide Not Amounting to Murder"` got sliced off on Y-axes!
- **How we fixed it:** Applied custom dark glassmorphic tooltip styles (`#0f172a` background, subtle slate borders, crisp white typography), widened horizontal Y-axis margins cleanly, and formatted tooltips with explicit units (`cases` vs `cases / 10M pop.`).

### Bug 2: Raw Counts Overshadowing Smaller States & UTs
- **What went wrong:** When viewing All India in raw counts, Uttar Pradesh, Maharashtra, and Delhi naturally dominated the top bars purely because of population size.
- **How we fixed it:** Added the one-click **`Raw Count` / `Per 10M Pop.`** metric switch (`stateMetric`), letting policymakers instantly compare proportional judicial pressure across all 36 states and Union Territories!

---

## Try It Yourself!

1. Open [https://legal-frontend-eta.vercel.app/](https://legal-frontend-eta.vercel.app/) and click the **Policy Insights** tab.
2. Flip the State Burden chart toggle between **Raw Count** and **Per 10M Pop.** to see how rankings shift once population is factored in!
3. Select any specific state from the top-right **All India (36 States & UTs)** dropdown to generate a state-specific legislative brief and IPC ↔ BNS 2023 breakdown!
