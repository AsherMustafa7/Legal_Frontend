# Feature 03 — Algorithm Clustering Lab, 2D Scatter Plot & Auto-Recluster Tracker

Hey people! Now we're onto the data-science playground of NyayaGeo: `feature/clustering-lab` (supercharged with our 2D SVD Cluster Scatter Plot and live Auto-Reclustering progress tracker)!

Now you might think, *"Trying to display K-Means, GMM, LDA, and DBSCAN metrics — Silhouette, Calinski-Harabasz, Davies-Bouldin, Pairwise ARI/NMI agreement, top cluster keywords, a 2D embedding scatter plot, AND a live background auto-reclustering counter — how do you fit all of that on one page without overwhelming people?"*

Believe me, it came out super clean! Let's walk through how `ClusteringLab.tsx` organizes all of that into intuitive, interactive visual panels.

---

## What Problem Does This Feature Solve?

1. **Honest Head-to-Head ML Benchmarking:** Lets researchers compare **K-Means**, **GMM**, **LDA**, and **DBSCAN** side-by-side on **Supreme Court (`27,483` cases)**, **High Court (`5,427` cases)**, and **Combined** corpora — seeing immediately which algorithm yields tighter clusters, higher label coverage, and stronger pairwise agreement!
2. **Making Unsupervised Clusters Visual (2D SVD Scatter Plot):** Numbers like `Silhouette = 0.24` are abstract; plotting actual judgments as color-coded dots in 2D SVD text space lets anyone *see* how murder, cheating/fraud, property disputes, and environmental cases separate!
3. **Real-Time Auto-Reclustering Transparency + Safe Admin Controls:** Shows live progress toward the automatic 50-case background ML refresh (`pending_new_cases / threshold`), while letting authorized admins enter their `X-Admin-Key` to run custom live clustering experiments safely!

---

## Deep File-by-File Walkthrough

### `src/components/ClusteringLab.tsx` (~612 lines)
Let's trace the data flow and every major panel inside `ClusteringLab.tsx`:

1. **Parallel Data Boot (`loadRuns()`):**
   - Fires `Promise.all([api.getClusteringRuns(), api.getAutoClusterStatus()])` on mount so both historical benchmark runs and the live PostgreSQL auto-cluster counter render together cleanly.
   - Uses a memoized deduplicator (`scopedRuns` via `useMemo`) that filters `runs` by the active `scope` (`supreme_court` | `high_court` | `combined`) and keeps the **latest run per algorithm** (`kmeans`, `gmm`, `lda`, `dbscan`) so charts stay crisp even after multiple experiments!
2. **Live Auto-Reclustering Status Banner:**
   - Reads `autoStatus` (`AutoClusterStatus`) from `GET /api/clustering/status`:
     - Displays the live counter (`0 / 50 new unique cases`), percentage progress bar (`0% → 100%`), lock status badge (`Idle` vs `Re-clustering Running...`), and `last_clustered_at` timestamp.
     - Automatically detects `autoStatus.admin_key_required`: when `true` (like on our public Hugging Face Space), it renders a sleek **Admin Key** password input with a `<Lock />` icon right next to the manual runner!
3. **Corpus Scope Switcher & Algorithm KPI Cards:**
   - Lets you toggle between **Supreme Court (`27,483` cases)**, **High Court (`5,427` cases)**, and **Combined**.
   - Color-codes every algorithm consistently across the entire page (`ALGO_COLORS`: K-Means Indigo `#6366f1`, GMM Emerald `#10b981`, LDA Amber `#f59e0b`, DBSCAN Rose `#f43f5e`).
4. **Interactive `Recharts` Benchmark Charts:**
   - **Silhouette Score & Label Coverage % BarChart:** Compare cluster separation and named crime-label coverage across algorithms at a glance.
   - **Calinski-Harabasz & Davies-Bouldin Metrics:** Displays exact metric values with plain-English directional hints (`higher is better` vs `lower is better`) so non-ML reviewers understand the scores immediately!
   - **Pairwise ARI & NMI Agreement Chart:** Visualizes Adjusted Rand Index and Normalized Mutual Information between algorithm pairs (e.g., `K-Means vs GMM`, `K-Means vs LDA`) to show cross-method consensus.
5. **Interactive 2D Cluster Embedding Scatter Plot (`ScatterChart`):**
   - Triggered automatically via a `useEffect` (with an `if (!cancelled)` race-condition guard!) whenever `scope`, `projAlgo`, or `expK` changes.
   - Calls `api.getClusteringProjection({ corpus_scope: scope, algorithm: projAlgo, k: expK, max_cases: 260 })` and plots `(x, y)` coordinates colored by crime/cluster — hovering any dot reveals the actual case title, court, state, and cluster label!
6. **Live Custom Experiment Runner:**
   - Interactive controls for `expScope`, `expK` (number of clusters), `expMaxCases`, algorithm checkboxes, and optional `adminKey`.
   - Clicking **Run Experiment** calls `api.runClustering(..., adminKey)`, shows a loading spinner, refreshes all benchmark charts & the live status bar upon completion, or displays a clear inline error if `403 Forbidden` (wrong/missing Admin Key).

---

## Real Issues We Hit (and How We Tackled Them!)

### Bug 1: Stale Race Conditions When Rapidly Switching Scatter Plot Algorithms
- **What went wrong:** If a user clicked `K-Means` → `LDA` → `DBSCAN` rapidly on the 2D scatter plot, an older slower API response could arrive *after* the newer one and overwrite the chart with the wrong algorithm!
- **How we fixed it:** Added the `let cancelled = false` cleanup flag inside the `useEffect` hook (lines 75–95 of `ClusteringLab.tsx`) so any outdated in-flight response is cleanly ignored!

### Bug 2: Preventing Public Visitors From Crashing Our Free Cloud CPU
- **What went wrong:** Clicking **Run Experiment** triggers live TF-IDF + SVD + 4 scikit-learn models on the backend — awesome locally, risky if left completely open on the public internet!
- **How we fixed it:** Wired `admin_key_required` from `GET /api/clustering/status` straight into the UI: locally (when `ADMIN_API_KEY` is blank) it runs in 1 click; on Vercel/Hugging Face it smoothly prompts for `X-Admin-Key`, while public PDF uploads still automatically feed the safe 50-case single-lock background re-clusterer!

---

## Try It Yourself!

1. Open [https://legal-frontend-eta.vercel.app/](https://legal-frontend-eta.vercel.app/) and click the **Clustering Lab** tab.
2. Toggle between **Supreme Court** (`27,483` cases) and **High Court** (`5,427` cases) to compare Silhouette, Coverage %, and Pairwise ARI/NMI!
3. Switch the 2D Scatter Plot algorithm dropdown (`K-Means`, `GMM`, `LDA`, `DBSCAN`) and hover over dots to inspect individual Indian court judgments in embedding space!
