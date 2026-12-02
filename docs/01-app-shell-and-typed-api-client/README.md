# Feature 01 — App Shell, Dark Legal-Tech Theme & Typed API Client

Hey people! Welcome to our starting foundation for `Legal_Frontend` — the React 19 + TypeScript + Vite app shell and typed API layer!

Now you might think, *"Oh, it's just `App.tsx` and `client.ts`, how interesting can that be?"* Actually, getting this layer right early is what made adding Semantic Zoom, Multi-PDF Batch Upload, IPC ↔ BNS crosswalks, and cloud Vercel deployment feel effortless later instead of a refactor nightmare. Let's walk through what every file does!

---

## What Problem Does This Feature Solve?

1. **Zero-guesswork Frontend ↔ Backend communication:** Every single FastAPI response shape (`HealthResponse`, `MapClusterItem`, `CaseDetail`, `BatchUploadResponse`, `AutoClusterStatus`, `PolicyInsightsResponse`, etc.) is strictly typed in one central file (`src/api/client.ts`), so TypeScript catches API mismatches at build time instead of letting pages crash at runtime.
2. **Seamless Local vs Cloud switching:** In local development, requests hit `/api/*` through Vite's dev proxy (`localhost:5173 → 127.0.0.1:8000`). In production on Vercel, setting one environment variable (`VITE_API_BASE_URL=https://ashermustafa7-legal-backend.hf.space`) points the entire app at our live Hugging Face Space with zero code edits!
3. **Always-fresh global header status:** The top navigation bar keeps live corpus size (`32,910 cases`) and optional LLM status (`Ollama: Active / Standby`) visible across all 4 workspaces — and refreshes automatically whenever you upload a new PDF!

---

## File-by-File Breakdown

- **`index.html`**
  - Entry HTML shell setting the `"NyayaGeo — Indian Judicial Crime & Geospatial Intelligence"` title and root mount `#root`.
- **`src/main.tsx`**
  - React 19 `createRoot` bootstrap mounting `<App />` inside `<StrictMode>` and loading Leaflet CSS + Tailwind styles.
- **`src/App.tsx`**
  - The top-level layout shell managing the active workspace tab (`map` | `clustering` | `extractor` | `insights`), fetching `GET /api/health` on startup, rendering the persistent glassmorphic navigation bar with the live total-case badge and Ollama pill, and passing a `onCaseSaved` callback into `PdfExtractorStudio` so saving a new judgment immediately updates the live header case count!
- **`src/api/client.ts`**
  - The **single source of truth** for all backend HTTP calls and TypeScript interfaces.
  - Builds `API_BASE` cleanly from `import.meta.env.VITE_API_BASE_URL` (trimming any accidental trailing slash!).
  - Exposes clean async helpers for every backend router:
    - **Health & Filters:** `fetchHealth()`, `fetchFilterOptions()`
    - **Geospatial & Cases:** `fetchIndiaGeoJson()`, `fetchMapClusters()`, `fetchMapCases()`, `fetchChoropleth()`, `fetchCaseDetail()`
    - **Extraction & Batch Upload:** `extractFromText()`, `extractFromPdf()`, `extractBatchPdfs()`
    - **Clustering Lab:** `fetchClusteringRuns()`, `fetchClusteringStatus()`, `fetchClusteringProjection()`, `triggerClusteringRun()` (passing optional `X-Admin-Key` header)
    - **Policy Insights:** `fetchPolicyInsights()`
- **`src/index.css`**
  - Imports Tailwind CSS v4 (`@import "tailwindcss";`) and defines custom dark-mode Leaflet overrides (tooltip/popup styling, zoom control contrast, custom cluster bubble animations, and clean scrollbars).
- **`src/vite-env.d.ts`**, **`vite.config.ts`**, **`tsconfig.json`**, **`package.json`**
  - Vite + React + Tailwind v4 plugin config with `/api` dev proxy to `http://127.0.0.1:8000`, strict TypeScript compiler checks (`tsc -b && vite build`), and pinned dependencies (`react` 19, `leaflet`, `leaflet.heat`, `recharts`, `lucide-react`).

---

## Real Issues We Hit (and How We Tackled Them!)

### 1. Local Vite Port Collision (`5173` jumping to `5174`)
- **What went wrong:** During early testing, background dev servers occasionally stayed bound to `5173`, causing Vite to auto-increment to `5174` — which didn't match the original CORS allowlist!
- **How we tackled it:** Added both `5173` and `5174` (for `localhost` and `127.0.0.1`) to `Legal_Backend`'s default `CORS_ORIGINS` and standardized killing old background processes cleanly before starting fresh dev sessions.

### 2. Trailing Slashes Breaking Cloud API URLs
- **What went wrong:** If someone configures `VITE_API_BASE_URL=https://ashermustafa7-legal-backend.hf.space/` (with a trailing `/`), naive string concatenation produces `https://...hf.space//api/health`, which can fail route matching or CORS!
- **How we tackled it:** Normalized `RAW_BASE.replace(/\/+$/, "")` inside `src/api/client.ts` so every request URL is guaranteed crisp and slash-safe.
