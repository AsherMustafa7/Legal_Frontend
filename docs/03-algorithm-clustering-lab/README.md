# Feature 03 — Algorithm Clustering Lab, 2D Scatter Plot & Auto-Recluster Tracker

Hey people! Now we're onto `feature/clustering-lab` (plus its 2D scatter plot & live auto-cluster upgrades)!

Now you might think, *"How do you show four unsupervised ML algorithms — K-Means, GMM, LDA, and DBSCAN — plus Silhouette scores, Calinski-Harabasz, Davies-Bouldin, Pairwise ARI/NMI matrices, AND a 2D cluster map without making the screen look like an unreadable spreadsheet?"*

That's literally what `ClusteringLab.tsx` was designed to make fun and visual! Let's walk through how it works.

---

## What Problem Does This Feature Solve?

1. **Side-by-Side Research Evaluation:** Lets you compare how K-Means, GMM, LDA, and DBSCAN perform across **Supreme Court (27,483 cases)**, **High Court (5,427 cases)**, and **Combined** corpora in one interactive view.
2. **Visualizing High-Dimensional Legal Clusters:** Renders an interactive **2D SVD Cluster Projection** scatter plot (`Recharts`) where every dot is a real Indian judgment positioned by its text similarity, colored by crime/cluster — with rich hover tooltips!
3. **Real-Time Auto-Reclustering Visibility:** Displays a live progress bar tracking how many new unique PDFs have been uploaded since the last ML run (`0 / 50` → `50 / 50`), plus a safe **Admin Key** field so authorized admins can trigger manual re-clustering on demand without exposing heavy ML jobs to anonymous spam.

---

## File-by-File Breakdown

- **`src/components/ClusteringLab.tsx`**
  - **Live Auto-Clustering Status Banner:**
    - Fetches `GET /api/clustering/status` on mount and renders the progress bar (`pending_new_cases / threshold`), percentage (`0% → 100%`), active lock indicator (`Running...` vs `Idle`), and last auto-clustered timestamp.
    - Automatically detects `admin_key_required: true` from the backend and displays a clean password input for `X-Admin-Key` right next to the manual **Run Comparative Clustering** button!
  - **Corpus Scope & Benchmark Comparison Charts (`Recharts`):**
    - Scope selector (`All`, `Supreme Court`, `High Court`, `Combined`).
    - Bar charts comparing **Silhouette Score** (higher is better), **Label Coverage %**, **Calinski-Harabasz**, and **Davies-Bouldin** (lower is better) across all 4 algorithms.
    - **Pairwise ARI & NMI Agreement Chart:** Shows how much K-Means, GMM, LDA, and DBSCAN agree with each other on cluster assignments!
  - **2D Interactive Cluster Projection (`ScatterChart`):**
    - Fetches `GET /api/clustering/projection` and plots 2D SVD coordinates color-coded by dominant crime/cluster theme so you can visually inspect cluster separation and outliers.
  - **Cluster Top-Terms Explorer:**
    - Shows the top TF-IDF legal keywords defining each discovered cluster (e.g., `murder`, `ipc 302`, `sessions`, `witness`, `dacoity`, `cheating 420`).

---

## Real Issues We Hit (and How We Tackled Them!)

### 1. Public Cloud Server Protection Without Breaking Local Research
- **What went wrong:** Locally, clicking **"Run Comparative Clustering"** freely is awesome — but on a public Hugging Face Space, leaving a heavy 4-algorithm scikit-learn endpoint completely open lets anyone spam clicks and spike CPU!
- **How we tackled it:** Wired `GET /api/clustering/status` to tell the UI whether `admin_key_required` is enabled. When running locally (`ADMIN_API_KEY` blank), the button runs with one click; on the live cloud deployment, the UI cleanly shows the optional Admin Key input and sends it via the `X-Admin-Key` header (returning a helpful message if invalid).

### 2. Keeping Precomputed Research Benchmarks Clean Alongside Live Runs
- **What went wrong:** During early automated tests, small 60-case and 250-case pytest runs accumulated in local SQLite alongside the real 27,483-case Supreme Court and 5,427-case High Court benchmarks.
- **How we tackled it:** Filtered small `<500`-case test runs during cloud sync (`sync_to_cloud.py`) and grouped benchmark views cleanly by `corpus_scope` in `ClusteringLab.tsx`, keeping the SC vs HC thesis/research numbers front and center!
