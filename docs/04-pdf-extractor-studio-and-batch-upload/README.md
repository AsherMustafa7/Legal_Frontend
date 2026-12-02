# Feature 04 — Live PDF Extractor Studio & Public Multi-PDF Batch Upload

Hey people! Now we're onto the interactive demo weapon of NyayaGeo: the **PDF Extractor Studio** from `feature/pdf-extractor-and-insights` + our **Public 20-File Batch Upload & Gatekeeper/Dedup Badges** from `feature/multi-pdf-upload-and-cluster-status`!

Think about what happens when you show this project to an examiner, professor, lawyer, or recruiter. They love the 32,910-case India Crime Map — and then they ALWAYS ask: *"Okay, cool... what happens if I hand you a brand-new court PDF right now? Or what if I try uploading my resume to break it?"*

That's literally what `PdfExtractorStudio.tsx` was built to nail live on screen! Let's walk through how all three upload modes work under the hood.

---

## What Problem Does This Feature Solve?

1. **Three Seamless Workflows in One Studio:**
   - **Single PDF Upload (`mode === 'pdf'`):** Drop one Indian High Court or Supreme Court `.pdf` (`<= 10 MB`), extract metadata + location + IPC↔BNS crosswalk, verify its pin on an embedded mini Leaflet map, and optionally save to Neon PostgreSQL!
   - **Multi-PDF Batch Upload (`mode === 'batch'`):** Select up to **20 PDFs at once** (`Array.from(files).slice(0, 20)`), process all 20 completely in memory on Hugging Face Spaces, and get an instant summary dashboard + per-file status table!
   - **Paste Judgment Text (`mode === 'text'`):** Paste raw text — OR click our two built-in one-click demos (**Allahabad HC Hamirpur Disambiguation Demo** & **Supreme Court Bombay/Pune Fraud Appeal Demo**) to show off court-aware disambiguation in 2 seconds flat without even needing a PDF on disk!
2. **Crystal-Clear Gatekeeper & 3-Layer Deduplication Transparency:**
   Instead of black-box silence, every uploaded file renders clear visual status badges:
   - **`Inserted`** (green) — Brand-new unique case saved to DB (and increments the 50-case auto-recluster counter!).
   - **`Enriched`** (blue) — Matched an existing case on Layer 2/3 and upgraded its missing district/confidence in place!
   - **`Duplicate Skipped`** (amber) — Already in DB (shows exactly which layer caught it: `file_hash`, `content_fingerprint`, or `legal_key`!).
   - **`Rejected (Non-Legal)`** (red) — Blocked in `<5ms` by the Indian Legal Authenticity Gatekeeper!
3. **Instant Live Sync With the Rest of the App:**
   Whenever a single PDF or batch inserts/enriches at least 1 case (`bres.summary.inserted > 0 || bres.summary.enriched > 0`), `PdfExtractorStudio` calls the `onCaseSaved()` callback from `App.tsx`, immediately refreshing the top-bar total case counter (`32,910 → 32,911`) and the live auto-recluster progress bar!

---

## Deep File-by-File Walkthrough

### `src/components/PdfExtractorStudio.tsx` (~641 lines)
Let's trace the exact state & UX pieces inside `PdfExtractorStudio.tsx`:

1. **Built-In Demo Judgments (`SAMPLE_HC_TEXT` & `SAMPLE_SC_TEXT`, lines 25–39):**
   - `SAMPLE_HC_TEXT`: An Allahabad High Court murder appeal mentioning `"Police Station Kotwali, District Hamirpur"` — specifically designed to demonstrate live that our extractor resolves `Hamirpur` to **Uttar Pradesh** (not Himachal Pradesh!) based on Allahabad High Court jurisdiction!
   - `SAMPLE_SC_TEXT`: A Supreme Court appeal arising from `"the High Court of Bombay"` involving Section 420 IPC, Section 406 IPC, and PMLA in **Pune district** — demonstrating Supreme Court appealed-HC jurisdiction narrowing + IPC ↔ BNS crosswalk!
2. **Mode Switcher & Guarded Controls:**
   - State: `mode: 'pdf' | 'batch' | 'text'`, `selectedFile`, `batchFiles`, `rawText`, `useOllama`, `saveToDb`, `loading`, `error`, `result`, `batchResult`.
   - `handleBatchFilesChange`: Safely caps selection at 20 PDFs (`slice(0, 20)`) matching `MAX_BATCH_UPLOAD_FILES` on the backend.
   - `saveToDb` toggle defaults to `true` (saving real unique legal cases into Neon) and can be unchecked anytime for safe **Preview Only** testing!
   - `useOllama` toggle automatically respects `ollamaAvailable` passed from `App.tsx` (gracefully disabled/standby on cloud servers without local Ollama).
3. **Unified Extraction Runner (`runExtraction()`, lines 69–118):**
   - Routes cleanly to `api.extractBatchPdfs(batchFiles, saveToDb)`, `api.extractPdf(selectedFile, useOllama, saveToDb)`, or `api.extractText(...)`.
   - Clears stale single/batch state on mode switches so results never visually mix.
   - Calls `onCaseSaved()` whenever the DB changed so global header totals stay live!
4. **Rich Single-Case Result View + Embedded Mini Verification Map:**
   - Renders extracted court hierarchy & canonical court name, case title, parties, judgment date, crime pills, **IPC ↔ BNS 2023 statutory mapping chips**, extraction tier badges (`tier1_regex_gazetteer`, etc.), location provenance (`method`, `confidence`, `context` quote), and dedup action badge.
   - Embeds a live **React-Leaflet Mini Map** (`<MapContainer>` + Esri Dark Gray `<TileLayer>` + colored `<CircleMarker>`) centered directly on `(result.location.latitude, result.location.longitude)` so you can visually verify the pin immediately!
5. **Multi-PDF Batch Summary & Per-File Audit Table:**
   - Displays 5 summary KPI tiles: `Total Uploaded`, `Inserted`, `Enriched`, `Duplicates Skipped`, and `Rejected (Non-Legal)` — plus the live **Auto-Recluster Progress Bar** (`pending_new_cases / threshold`) right beneath!
   - Renders a per-file breakdown table showing each PDF's filename, status badge, dedup layer (if matched), resolved court/state/district, and crime category (or Gatekeeper rejection reason!).

---

## Real Issues We Hit (and How We Tackled Them!)

### Bug 1: Non-Legal Rejections (`HTTP 422`) Showing `[object Object]`
- **What went wrong:** When someone uploaded a resume or pasted a grocery bill, FastAPI returned a structured `422` payload (`{ detail: { message: "Rejected by Legal Document Gatekeeper...", validation: {...} } }`). Early error handling tried to render `detail` as a string, displaying `[object Object]`!
- **How we fixed it:** Updated `src/api/client.ts` to inspect `typeof body.detail === 'object'` and unwrap `body.detail.message`, displaying a crisp red Gatekeeper alert explaining *exactly* why the document was rejected!

### Bug 2: Mini Verification Map Re-Using Old Coordinates on Second Upload
- **What went wrong:** In React-Leaflet, `<MapContainer center={[lat, lon]}>` only reads `center` on initial mount — so if you extracted a Mumbai case and then extracted an Allahabad case right after, the mini map stayed zoomed on Mumbai!
- **How we fixed it:** Keyed the mini `<MapContainer key={`${lat}-${lon}`}>` on the resolved coordinates so every new extraction snaps the verification map straight onto the new district cleanly!

---

## Try It Yourself!

1. Open [https://legal-frontend-eta.vercel.app/](https://legal-frontend-eta.vercel.app/) → **PDF Extractor** tab.
2. Switch to **Paste Judgment Text**, click **Load Allahabad HC Demo**, uncheck `Save to Database` if you just want a preview, and click **Extract & Geocode** — watch `Hamirpur` resolve straight to **Uttar Pradesh** on the mini map with **IPC 302 ↔ BNS 103** chips!
3. Try pasting a fake grocery bill — watch the **Indian Legal Gatekeeper** block it cleanly in milliseconds!
4. Switch to **Multi-PDF Batch (20)** and drop multiple PDFs (for example from `Demo_PDFs/`, including the duplicate pair!) to watch `Inserted` + `Duplicate Skipped` badges appear side-by-side!
