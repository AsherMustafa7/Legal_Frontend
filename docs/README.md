# NyayaGeo Frontend — Feature-by-Feature Deep Dive Docs

Hey everyone! Welcome to the `Legal_Frontend` documentation hub.

So you just opened this React 19 + TypeScript + Vite + Leaflet + Recharts codebase and thought, *"Okay, an interactive 36-state India Crime Map with Semantic Zoom, a live ML Clustering Lab, a Multi-PDF Extractor Studio, and a Lawmaker Policy Dashboard — how does all of this fit together without turning into spaghetti?"*

Good news: it's way cleaner and more modular than it looks! We split the entire frontend into **6 self-contained feature folders**, each with its own conversational `README.md` walking you through:
- **What user problem the feature solves**,
- **What every single file in that feature does** and how the data flows,
- **The exact UI, tile-provider, TypeScript, and Vercel deployment issues we hit** — and how we fixed them!

---

## Feature Map

| # | Feature Folder | What's Inside |
|---|---|---|
| 01 | [`01-app-shell-and-typed-api-client/`](./01-app-shell-and-typed-api-client/README.md) | App bootstrap, 4-tab navigation header, Tailwind CSS v4 dark legal-tech theme & the typed `client.ts` API bridge |
| 02 | [`02-india-crime-map-and-semantic-zoom/`](./02-india-crime-map-and-semantic-zoom/README.md) | Interactive 36-state India Crime Map, free Esri/OSM/Clean basemaps, Smart Semantic Zoom, Heatmap, Per-10M Pop choropleth & Case Detail Drawer |
| 03 | [`03-algorithm-clustering-lab/`](./03-algorithm-clustering-lab/README.md) | Comparative K-Means/GMM/LDA/DBSCAN charts, pairwise ARI/NMI matrix, 2D SVD cluster scatter plot & live auto-recluster threshold bar |
| 04 | [`04-pdf-extractor-studio-and-batch-upload/`](./04-pdf-extractor-studio-and-batch-upload/README.md) | Single PDF, Multi-PDF Batch (20 files) & Paste Text workflows, one-click demos, mini map & Legal Gatekeeper / 3-Layer Dedup feedback badges |
| 05 | [`05-lawmaker-policy-insights-dashboard/`](./05-lawmaker-policy-insights-dashboard/README.md) | Regional legislative briefs, Raw vs Per-10M-Population charts, top crimes, IPC + BNS 2023 statutory breakdown & 1980–2025 historical trends |
| 06 | [`06-deployment-vercel-docker-and-ci/`](./06-deployment-vercel-docker-and-ci/README.md) | Hosting live on Vercel (on `develop`), `vercel.json`, `Dockerfile` + `nginx.conf`, CORS wiring & GitHub Actions CI |

---

## How the Frontend Flows at a Glance

```text
  src/main.tsx  ──►  src/App.tsx (Top Nav + Live Case Counter + Tab Switcher)
                           │
        ┌──────────────────┼────────────────────┬─────────────────────┐
        ▼                  ▼                    ▼                     ▼
  [02] IndiaCrimeMap   [03] ClusteringLab  [04] PdfExtractorStudio  [05] PolicyInsights
        │                                       │
        ▼                                       └──► Uploads PDFs ──► Triggers Backend Counter
  CaseDetailDrawer                                   & Refreshes Live Total in App.tsx!
        │
        └──────────────────┬────────────────────┘
                           ▼
                [01] src/api/client.ts (Typed Fetch Wrapper)
                           │
                           ▼
        Local Vite Proxy (/api)  OR  Live Cloud Backend (VITE_API_BASE_URL)
```

Start with **Feature 01** or jump straight to whichever tab you want to peek under the hood of!
