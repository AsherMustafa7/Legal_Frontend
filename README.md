# Legal_Frontend — NyayaGeo Interactive Web Dashboard

**Indian Judicial Crime Analytics & Geospatial Intelligence Platform — Interactive Web Dashboard**

### Live Deployment (Try It Right Now!)
- **Live Website (Vercel):** https://legal-frontend-eta.vercel.app/
- **Live Backend API & Swagger Docs (Hugging Face Spaces):** https://ashermustafa7-legal-backend.hf.space/docs
- **Feature-by-Feature Deep-Dive Docs:** [`docs/README.md`](./docs/README.md)

> **Branch Policy:** The `main` branch intentionally contains only this `README.md`. All application code and feature documentation live on the `develop` branch (integrated via `feature/*` branches). After cloning, switch to `develop`:
> ```bash
> git checkout develop
> ```

---

## Overview

`Legal_Frontend` is a modern **React + TypeScript + Vite** web application that connects to [Legal_Backend](https://github.com/AsherMustafa7/Legal_Backend) (`http://localhost:8000`) to visualize Indian Supreme Court and High Court legal cases across the map of India, compare unsupervised ML clustering algorithms, run live PDF extraction, and surface regional crime trends for lawmakers and researchers.

### Views & Features

1. **Interactive India Crime Map**
   - Full India state boundaries (`india_states.geojson`) with **State Choropleth** + **Color-Coded Crime Markers** (e.g., Red for Murder, Amber for Cheating/Fraud, Violet for NDPS, Cyan for Cybercrime, etc.).
   - Filter by **Court Level** (`All Courts`, `Supreme Court`, `High Courts`, or specific High Court), **Crime Categories**, **State**, **IPC Section**, **Year Range**, and **Search Query**.
   - Click any case pin or state to inspect structured metadata, court-aware location disambiguation provenance, IPC sections, Acts, and judgment summary.

2. **Algorithm Clustering Lab**
   - Side-by-side benchmark comparison of **K-Means**, **GMM**, **DBSCAN**, **LDA**, and **BERTopic** across Supreme Court and High Court corpora.
   - Interactive **Silhouette**, **Calinski-Harabasz**, **Davies-Bouldin**, and **Pairwise ARI/NMI Agreement** visualizations, plus an on-demand clustering runner.

3. **Live PDF & Text Extraction Studio**
   - Upload any Indian High Court or Supreme Court PDF (or paste judgment text) to inspect the **3-Tier Extraction Cascade** (`Regex + Court-Jurisdiction Gazetteer -> spaCy NER -> Optional Ollama LLM Fallback`), preview its resolved location on the map, and optionally save it into the database.

4. **Lawmaker Regional Policy Insights**
   - State-by-state and district-level crime prominence rankings, top IPC sections, court-level distribution, and multi-year filing trends designed to highlight which regions require targeted legislative attention.

---

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Mapping:** Leaflet + `react-leaflet` + India GeoJSON Choropleth
- **Charts:** Recharts

---

## Prerequisites

- **Node.js 18+** (tested on Node 22) & **npm 9+**
- **[Legal_Backend](https://github.com/AsherMustafa7/Legal_Backend)** running locally at `http://localhost:8000`

---

## Installation & Setup

### 1. Clone the repository and switch to `develop`

```bash
git clone https://github.com/AsherMustafa7/Legal_Frontend.git
cd Legal_Frontend
git checkout develop
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure API URL (optional)

By default the frontend connects to `http://localhost:8000`. To customize, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

```env
VITE_API_BASE_URL=http://localhost:8000
```

### 4. Run the Development Server

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser (with `Legal_Backend` running on `http://localhost:8000`).

### 5. Production Build

```bash
npm run build
npm run preview
```

---

## Feature-by-Feature Deep Dive Documentation

Want a fun, file-by-file walkthrough of every frontend workspace (plus the map-tile, TypeScript, CORS, and Vercel deployment issues we tackled)? Start at **[`docs/README.md`](./docs/README.md)**:

- [01 — App Shell, Dark Legal-Tech Theme & Typed API Client](./docs/01-app-shell-and-typed-api-client/README.md)
- [02 — Interactive India Crime Map, Smart Semantic Zoom & Case Detail Drawer](./docs/02-india-crime-map-and-semantic-zoom/README.md)
- [03 — Algorithm Clustering Lab, 2D Scatter Plot & Auto-Recluster Tracker](./docs/03-algorithm-clustering-lab/README.md)
- [04 — Live PDF Extractor Studio & Public Multi-PDF Batch Upload](./docs/04-pdf-extractor-studio-and-batch-upload/README.md)
- [05 — Lawmaker Regional Policy Insights Dashboard](./docs/05-lawmaker-policy-insights-dashboard/README.md)
- [06 — Cloud Deployment (Vercel), Docker/Nginx & GitHub Actions CI](./docs/06-deployment-vercel-docker-and-ci/README.md)
