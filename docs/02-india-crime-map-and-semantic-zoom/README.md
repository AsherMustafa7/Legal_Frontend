# Feature 02 — Interactive India Crime Map, Smart Semantic Zoom & Case Detail Drawer

Hey people! Now we're onto the star of the show — the screen everyone lands on first at [https://legal-frontend-eta.vercel.app/](https://legal-frontend-eta.vercel.app/)! This combines `feature/india-crime-map`, `fix/free-map-tiles`, `feature/heatmap-percapita-bns-and-cluster-viz`, and `feature/semantic-zoom-clusters-and-dedup-ui`.

Now you might think, *"Hold on — rendering **31,996 geocoded court cases** on an interactive map of India, with 36-state choropleth shading, Raw vs Per-10M-Population toggles, crime heatmaps, multi-crime filters, AND clickable detail drawers — isn't that going to turn my laptop fan into a jet engine?"*

Not even close! Wait till you see how **Smart Semantic Zoom** + logarithmic bubble sizing + viewport bounding-box clipping make 31,996 cases feel as snappy as Google Maps!

---

## How Smart Semantic Zoom Works (The Secret Sauce!)

Inside `src/components/IndiaCrimeMap.tsx`, a tiny React-Leaflet controller called **`MapViewportController`** listens to Leaflet's `zoomend` and `moveend` events and reports `{zoom, min_lat, max_lat, min_lon, max_lon}` (rounded to 4 decimal places).

When **Map Layer Mode = `Smart`** (the default!):

```text
  Zoom Level               What `IndiaCrimeMap.tsx` Fetches & Draws
  ──────────────────────────────────────────────────────────────────────────────────
  z <= 5  (All India)      api.getMapClusters({ level: 'state', ...filters })
                           ──► Draws 36 State/UT cluster bubbles (e.g. "3.7k", "2.6k")
                               colored by each state's dominant crime!
                               Clicking any state bubble smoothly calls `map.flyTo()` to z=7!

  z = 6..8 (State/Region)  api.getMapClusters({ level: 'district', ...filters })
                           ──► Draws crisp District-level bubbles across the state!
                               Clicking any district bubble flies smoothly to z=10!

  z >= 9  (City/Local)     api.getMapCases({ min_lat, max_lat, min_lon, max_lon, ...filters })
                           ──► Draws ONLY individual clickable case CircleMarkers inside
                               your exact screen bounding box! Click any pin -> CaseDetailDrawer!
```

And check out how we size cluster bubbles in `makeClusterBubbleIcon(count, color)` (lines 48–71 of `IndiaCrimeMap.tsx`):

```ts
const size = Math.min(54, Math.max(26, Math.round(22 + Math.log10(count + 1) * 10)))
const display = count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count)
```

Using `Math.log10(count + 1)` means a massive **3,700-case** Uttar Pradesh bubble (`~54px`) looks visibly bigger than a **10-case** Tripura bubble (`~32px`), without growing so huge that it covers neighboring states!

---

## Deep File-by-File Walkthrough

### 1. `src/components/IndiaCrimeMap.tsx` (~953 lines)
Let's break down its 4 clean internal sections:
- **Left Geospatial Filter Sidebar:**
  - **Court Hierarchy Switcher:** `All Courts` | `Supreme` | `High Court`.
  - **Multi-Crime Color-Coded Pills:** Click multiple crimes at once (e.g., `Murder` + `Dacoity`) to combine them, with a `"Show all 54 crime categories"` toggle so the sidebar stays tidy.
  - **Geographic & Statutory Filters:** State / UT dropdown (all 36 states/UTs), Specific Court dropdown, IPC Section input (type `302`, `420`, `376`...), Year From / Year To range inputs, and live keyword/district search box — plus a one-click **Reset** button.
  - **Map Layer Mode (`LayerMode`):** Switch anytime between:
    - `Smart` (auto State → District → Viewport Pins),
    - `Both` (Choropleth + Pins),
    - `States` (Choropleth polygons only),
    - `Pins` (Direct markers),
    - `Heat` (Smooth GPU-friendly `leaflet.heat` density overlay!).
  - **State Shading Metric (`MetricMode`):** Toggle between **`Raw Count`** and **`Per 10M Pop.`** — dynamically re-shading all 36 Indian state polygons so lawmakers can spot high per-capita rates in smaller states!
  - **Basemap Style (`BasemapMode`):** Toggle between **`Dark`** (Esri World Dark Gray Canvas), **`OSM`** (OpenStreetMap), and **`Clean`** (minimal tile-free dark canvas for clean thesis/report screenshots!) — 100% free, zero API keys!
- **Top HUD Pill Bar:**
  - Displays live `Matching: 31,996 cases`, `Clusters: 36`, and the active zoom indicator (`State Bubbles (z5)` → `District Bubbles (z7)` → `Viewport Pins (z10)`), plus a subtle spinner whenever a filter query is fetching.
- **36-State GeoJSON Choropleth Layer:**
  - Fetches `api.getIndiaGeoJson()` once on mount and joins every feature's `properties.canonical_state` to `choroplethByState[state]` for instant hover tooltips showing total cases, cases per 10M population, SC vs HC split, and dominant crime.
- **`MapViewportController` & Heatmap Sub-Layer:**
  - Handles smooth `map.flyTo(...)` animations when clicking cluster bubbles and cleanly mounts/unmounts `L.heatLayer(...)` when toggling Heatmap mode so zero stale canvas layers leak!

### 2. `src/components/CaseDetailDrawer.tsx`
Slide-over right-hand panel that opens whenever you click any individual case pin on the map:
- Fetches full case metadata via `api.getCaseDetail(caseId)` (with a clean loading state and Escape/backdrop close).
- **Header & Parties Card:** Shows Court Hierarchy badge (`Supreme Court` vs `High Court`), canonical court name, full case title, Petitioner vs Respondent, and judgment date/year.
- **Court-Aware Location Provenance Card:** Shows resolved City / District / State, `geo_precision` (`city` / `district` / `state`), `location_method`, visual confidence bar (`0%–100%`), and the exact quoted text snippet (`location_context`) that justified the location!
- **IPC ↔ BNS 2023 Crosswalk Chips:** Renders side-by-side statutory cards translating legacy IPC sections (like `IPC 302`) into their new **Bharatiya Nyaya Sanhita 2023** counterparts (`BNS 103 — Murder`)!
- **ML Clustering & Consensus Badges:** Displays the multi-algorithm `consensus_label` alongside individual K-Means, GMM, LDA, and DBSCAN labels stamped by our ML engine.
- **Acts, Keywords & Judgment Summary:** Clean scrollable view of extracted statutes, keywords, and summary excerpt.

---

## Real Issues We Hit (and How We Tackled Them!)

### Bug 1: CARTO Suddenly Plastering `"CARTO API KEY REQUIRED"` Over All of India!
- **What went wrong:** Our first dark map used CartoDB DarkMatter tiles, and halfway through development CARTO began returning giant watermarked `"API KEY REQUIRED"` tiles!
- **How we fixed it (`fix/free-map-tiles`):** Swapped immediately to **100% free, zero-API-key tile providers** with an interactive 3-way Basemap Style toggle:
  - **Dark:** Esri World Dark Gray Canvas (crisp dark theme that lets our red/amber/violet crime bubbles shine!),
  - **OSM:** OpenStreetMap standard tiles for street-level zooming,
  - **Clean:** Pure tile-free slate background for super clean publication screenshots!

### Bug 2: The "Why Do Localhost and Vercel Look Different?" Scare!
- **What went wrong:** Right after deploying Vercel for the first time, the live map showed colorful 1–10 bubbles per state (`300 cases`) while localhost showed big red/purple bubbles (`31,996 cases`).
- **Why it happened:** Not a map bug at all — Neon had just auto-seeded our balanced `300-case` starter sample (~10 cases/state), while localhost had the full `32,910` corpus! The moment we synced all `32,910` cleaned cases into Neon over HTTPS, Vercel matched localhost identically!

### Bug 3: Map Invisible on Mobile Phones (0px Height Squeeze!)
- **What went wrong:** On desktop (`>= 1024px`), the filter sidebar and map sit side-by-side (`lg:flex-row`). On mobile (`flex-col h-[calc(100vh-4rem)] overflow-hidden`), the `shrink-0` sidebar expanded to fill 100% of the phone screen height, squeezing `<main>` (and Leaflet's `<MapContainer>`) down to `0px`!
- **How we fixed it (`fix/mobile-responsive-map`):** Turned the filter sidebar into a smooth **slide-over drawer** on mobile/tablet (`< lg`) with a floating **Filters** button (+ active filter count badge) right in the top HUD bar, used `100dvh` height so mobile browser address bars never clip the map, set initial portrait-phone zoom to `4` so all 36 states fit nicely, and added `map.invalidateSize()` on mount + window resize!

---

## Try It Yourself!

1. Open [https://legal-frontend-eta.vercel.app/](https://legal-frontend-eta.vercel.app/) and click any State bubble (e.g., Uttar Pradesh `3.7k`) — watch it smoothly zoom into District bubbles, then click a District bubble to load live viewport pins and open the **Case Detail Drawer**!
2. Flip **State Shading Metric** from **Raw Count** to **Per 10M Pop.** and watch smaller states/UTs jump out immediately!
3. Flip **Map Layer Mode** to **Heat** and **Basemap Style** to **OSM** or **Clean**!
