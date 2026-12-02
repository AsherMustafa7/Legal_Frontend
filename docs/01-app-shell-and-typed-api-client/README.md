# Feature 01 — App Shell, Dark Legal-Tech Theme & Typed API Client

Hey people! Welcome to the starting line of `Legal_Frontend` — our React 19 + TypeScript + Vite application shell and the typed `src/api/client.ts` bridge!

Now you might think, *"Okay, an `App.tsx` shell and a `fetch` helper — how much is really going on there?"* Believe me, getting these foundational files super clean early is the exact reason we were able to bolt on **Smart Semantic Zoom**, **20-file Multi-PDF Batch Upload**, **IPC ↔ BNS 2023 crosswalk cards**, **2D ML cluster projections**, and **Vercel cloud hosting** later without ever breaking existing tabs!

Let's open the hood and walk through every file cleanly.

---

## What Problem Does This Feature Solve?

1. **Zero-mystery Frontend ↔ Backend contracts:** Instead of scattering raw `fetch('http://localhost:8000/...')` calls and untyped `any` objects across components, every single request and TypeScript interface lives in ONE place (`src/api/client.ts`). If a backend field changes, `tsc -b` catches it immediately before you ever deploy!
2. **One codebase for BOTH Local Dev and Global Vercel Production:** Locally, requests hit `/api/*` seamlessly via Vite's dev proxy (`localhost:5173 → 127.0.0.1:8000`). On Vercel (`https://legal-frontend-eta.vercel.app/`), setting `VITE_API_BASE_URL=https://ashermustafa7-legal-backend.hf.space` routes every call straight to our live Hugging Face Space — zero code edits!
3. **Live Global Status Across All 4 Workspaces:** `App.tsx` loads `api.getFiltersMetadata()` once on mount, keeps the live total case badge (`32,910 cases`) and Tier-3 LLM status pill (`Ollama: Online / Standby`) pinned in the sticky top header, and passes `refreshMetadata` down to `PdfExtractorStudio` (`onCaseSaved`) so saving a brand-new PDF immediately ticks up the global counter!

---

## How Data Flows Through the App Shell

```text
  index.html (#root)
       │
       ▼
  src/main.tsx (React 19 StrictMode + Leaflet CSS + Tailwind v4 CSS)
       │
       ▼
  src/App.tsx
       ├── Calls api.getFiltersMetadata() on mount -> populates `filtersMeta`
       ├── Renders sticky glassmorphic navbar:
       │     • Brand badge ("NyayaGeo — Indian Judicial Crime & Geospatial Intelligence")
       │     • 4 workspace tab pills: Map | Clustering Lab | PDF Extractor | Policy Insights
       │     • Live backend status pills (`32,910 cases`, `Ollama: Standby / Online`)
       └── Renders active workspace:
             • 'map'        -> <IndiaCrimeMap filtersMeta={filtersMeta} />
             • 'clustering' -> <ClusteringLab />
             • 'extractor'  -> <PdfExtractorStudio ollamaAvailable={...} onCaseSaved={refreshMetadata} />
             • 'insights'   -> <PolicyInsights filtersMeta={filtersMeta} />
```

---

## Deep File-by-File Walkthrough

### 1. `src/App.tsx` (~127 lines)
- Manages just 3 crisp top-level states: `activeTab` (`'map' | 'clustering' | 'extractor' | 'insights'`), `filtersMeta` (`FiltersMetadata | null`), and `apiError` (`string | null`).
- **`refreshMetadata()`:** Calls `api.getFiltersMetadata()`. If the backend is unreachable (e.g., someone started the frontend without the backend locally), it cleanly flips the header pill to a red **`Backend Offline`** badge instead of crashing with a white screen!
- Passes `filtersMeta` down to both `IndiaCrimeMap` (for dropdowns & 54 crime filter pills) and `PolicyInsights` (for the 36-state dropdown) so we don't fetch metadata twice.

### 2. `src/api/client.ts` (~396 lines — The Single Source of Truth)
- **Smart Base URL Resolution:**
  - Reads `import.meta.env.VITE_API_BASE_URL` and strips any accidental trailing `/` (`rawBase.replace(/\/+$/, '')`) so URLs never turn into `https://...hf.space//api/health`.
- **Full TypeScript Domain Models:**
  - Exports strict interfaces matching every backend schema: `HealthResponse`, `FiltersMetadata`, `MapCasePoint`, `MapCasesResponse`, `SemanticClusterBubble`, `SemanticClustersResponse`, `StateChoroplethRow`, `IpcBnsMapping`, `CaseDetail`, `ExtractionResult`, `BatchUploadResult`, `AutoClusterStatus`, `ClusteringRunDTO`, `ClusterProjectionResponse`, and `RegionalInsightsResponse`.
- **Clean `api` Object:**
  - `api.getFiltersMetadata()`, `api.getIndiaGeoJson()`, `api.getMapClusters(...)`, `api.getMapCases(...)`, `api.getChoropleth(...)`, `api.getCaseDetail(id)`
  - `api.extractText(...)`, `api.extractPdf(file, useOllama, saveToDb)`, `api.extractBatchPdfs(files, saveToDb)`
  - `api.getClusteringRuns()`, `api.getAutoClusterStatus()`, `api.getClusteringProjection(...)`, `api.runClustering(..., adminKey)`
  - `api.getRegionalInsights(courtLevel, state)`
- **Human-Friendly Error Unwrapping:** When FastAPI returns structured errors (like HTTP `422` from the Legal Document Gatekeeper `{detail: {message: "..."}}`), the helper unwraps `detail.message` or `detail` cleanly instead of showing `[object Object]`!

### 3. `src/index.css`, `src/main.tsx`, `index.html`
- `src/index.css` loads **Tailwind CSS v4** (`@import "tailwindcss";`) and adds custom dark-mode Leaflet overrides (dark tooltip cards, readable zoom buttons, smooth cluster bubble styling, and custom slim dark scrollbars).
- `src/main.tsx` imports `leaflet/dist/leaflet.css` globally so both the main India Crime Map and the Extractor Studio's mini verification map render tiles and pins crisply.

### 4. `vite.config.ts`, `tsconfig.json`, `package.json`, `src/vite-env.d.ts`
- `vite.config.ts` proxies `/api` to `http://127.0.0.1:8000` during local `npm run dev` (zero CORS friction while developing locally!).
- `package.json` wires `npm run build` to **`tsc -b && vite build`** — guaranteeing zero TypeScript regressions before Vite bundles the production assets!

---

## Real Issues We Hit (and How We Tackled Them!)

### Bug 1: Local Port Collision (`5173` Auto-Jumping to `5174`)
- **What went wrong:** When an earlier dev server stayed alive on port `5173`, Vite silently started on `5174` — which originally failed CORS against FastAPI!
- **How we fixed it:** Added both `5173` and `5174` (`localhost` and `127.0.0.1`) to the backend's default `CORS_ORIGINS`, AND ensured Vite's `/api` proxy routes cleanly on any local port.

### Bug 2: Trailing Slashes on `VITE_API_BASE_URL`
- **What went wrong:** Pasting `https://ashermustafa7-legal-backend.hf.space/` (with a trailing slash) into Vercel env vars would generate double slashes (`//api/...`).
- **How we fixed it:** Stripped trailing slashes automatically inside `src/api/client.ts` before building every endpoint URL.

---

## Try It Yourself!

```bash
# Verify strict TypeScript type-checking + production Vite bundle
npm run build

# Start local dev server (proxies /api -> http://127.0.0.1:8000)
npm run dev
```
