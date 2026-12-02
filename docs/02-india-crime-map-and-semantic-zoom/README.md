# Feature 02 — Interactive India Crime Map, Smart Semantic Zoom & Case Detail Drawer

Hey people! Now we're onto the centerpiece everyone clicks first: `feature/india-crime-map`, `fix/free-map-tiles`, `feature/heatmap-percapita-bns-and-cluster-viz` (the map upgrades), and `feature/semantic-zoom-clusters-and-dedup-ui`!

Now you might think, *"Drawing 32,910 geocoded Indian court cases on a Leaflet map with state choropleth shading, heatmaps, multi-crime filters, AND drill-down drawers — isn't that going to lag like crazy?"*

Not at all — wait till you see how **Smart Semantic Zoom** makes 32,910 cases feel as snappy as Google Maps!

---

## What Problem Does This Feature Solve?

1. **National-to-Street Geospatial Exploration:** Let researchers, lawyers, and lawmakers visually explore Indian Supreme Court & High Court crime patterns across all **36 States & Union Territories** without freezing the browser.
2. **Fair Population Context:** Toggle the state choropleth between **Raw Count** (total judgments) and **Per 10M Pop.** (judgments per 10 million residents) so smaller states aren't visually buried under giant population centers.
3. **Full Judgment Transparency:** Clicking any case pin opens the slide-over **Case Detail Drawer** showing the exact court, parties, date, crime tags, **IPC ↔ BNS 2023 statutory crosswalk chips**, **court-aware location provenance** (why the extractor picked that district and how confident it was!), and **ML Clustering consensus badges**.

---

## How Smart Semantic Zoom Works

```text
  Leaflet Zoom Level     What the Map Requests & Renders
  ──────────────────────────────────────────────────────────────────────────────
  z <= 5  (All India)    GET /api/map/clusters?level=state
                         ──► Renders 36 crisp State/UT summary bubbles (sized & colored
                             by dominant crime). Click a bubble to smoothly zoom in!

  z = 6..8 (Regional)    GET /api/map/clusters?level=district
                         ──► Renders District-level summary bubbles across the region!

  z >= 9  (City/Local)   GET /api/map/cases?min_lat=...&max_lat=...&min_lon=...&max_lon=...
                         ──► Fetches ONLY individual case pins inside the current screen
                             bounding box — click any pin to open CaseDetailDrawer!
```

Plus, power users can switch **Map Layer Mode** anytime between **Smart**, **Both**, **States** (choropleth only), **Pins**, and **Heat** (smooth `leaflet.heat` density overlay)!

---

## File-by-File Breakdown

- **`src/components/IndiaCrimeMap.tsx`**
  - **Left Geospatial Filter Sidebar:**
    - Court hierarchy toggle (`All Courts` | `Supreme` | `High Court`),
    - Multi-crime color-coded filter pills (with expandable `"Show all 54 crime categories"` drawer),
    - State / Union Territory dropdown (all 36 states/UTs), Specific Court dropdown, IPC section input, Year From / Year To range, and keyword/district search,
    - **Map Layer Mode** switcher (`Smart` | `Both` | `States` | `Pins` | `Heat`),
    - **State Shading Metric** switcher (`Raw Count` | `Per 10M Pop.`),
    - **Basemap Style** switcher (`Dark` | `OSM` | `Clean`) — 100% free, zero API keys required!
  - **Leaflet Map Engine:**
    - Mounts and updates the 36-state `GeoJSON` choropleth layer with rich hover tooltips (showing state name, total cases, cases per 10M population, and top crime).
    - Tracks live map `zoomend` and `moveend` events to drive **Smart Semantic Zoom** automatically (debounced cleanly so panning doesn't spam the API).
    - Renders interactive HTML circle cluster bubbles (showing `3.7k`, `2.6k`, etc.) colored by the dominant crime category, individual clickable case markers, and optional `leaflet.heat` intensity canvas.
    - Displays a sleek live top pill bar (`Matching: 31,996 cases | Clusters: 36 | State Bubbles (z5)`).
- **`src/components/CaseDetailDrawer.tsx`**
  - Slide-over inspection panel triggered whenever you click a case pin (or a case preview).
  - Fetches `GET /api/cases/{id}` and renders:
    - Canonical court badge, court hierarchy (`Supreme Court` vs `High Court`), case title, petitioner vs respondent, and judgment date/year,
    - **Location Provenance card:** resolved City / District / State, `geo_precision`, `location_method`, confidence meter, and exact extracted text context snippet,
    - **IPC ↔ BNS 2023 Crosswalk chips:** side-by-side cards showing legacy IPC sections mapped to their Bharatiya Nyaya Sanhita 2023 equivalents,
    - **ML Cluster Consensus section:** displays `consensus_label` alongside individual K-Means, GMM, LDA, and DBSCAN assignments when available,
    - Extracted Acts, keywords, and judgment summary.

---

## Real Issues We Hit (and How We Tackled Them!)

### 1. The Dreaded `"CARTO API KEY REQUIRED"` Watermark!
- **What went wrong:** Originally our dark map used CartoDB DarkMatter tiles — and right in the middle of testing, CARTO plastered giant `"API KEY REQUIRED"` watermarks across the entire map of India!
- **How we tackled it (`fix/free-map-tiles`):** Replaced CARTO immediately with **100% free, zero-API-key basemaps**:
  - **Dark:** Esri World Dark Gray Canvas (with crisp dark styling that makes our colored state polygons and crime bubbles pop!),
  - **OSM:** Standard OpenStreetMap tiles for detailed street/district exploration,
  - **Clean:** Minimal zero-tile dark canvas for pure publication-ready choropleth screenshots!

### 2. Why Did the Live Vercel Map Look Different From Localhost at First?
- **What went wrong:** Right after deploying Vercel, the live map showed colorful 1–10 bubbles per state (`300 cases`) while localhost showed big red/purple bubbles (`31,996 cases`)!
- **Why it happened:** Not a frontend bug at all! The fresh Neon cloud database had auto-seeded our balanced `300-case` sample (`~10 cases per state`), whereas localhost had all `32,910` cases. Once we synced all `32,910` cleaned cases into Neon via HTTPS bulk-sync, the live Vercel map instantly matched localhost case-for-case!
