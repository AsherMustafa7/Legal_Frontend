# Feature 04 — Live PDF Extractor Studio & Public Multi-PDF Batch Upload

Hey people! Now we're onto `feature/pdf-extractor-and-insights` (the Extractor Studio half) + `feature/multi-pdf-upload-and-cluster-status`!

Imagine you're demoing NyayaGeo to a professor, lawyer, or policymaker and they say, *"Cool map — now prove it works on a brand-new court PDF I just downloaded!"*

That's literally what **PDF Extractor Studio** is built for. Drop 1 PDF, drop **20 PDFs at once**, or paste raw judgment text — and watch the entire 3-tier pipeline, Indian Legal Gatekeeper, 3-layer deduplicator, geocoding mini-map, IPC ↔ BNS crosswalk, and live auto-recluster counter fire right in front of your eyes!

---

## What Problem Does This Feature Solve?

1. **Instant Live Demo & Verification:** Lets users test single PDFs, batches of up to 20 PDFs, or pasted text — either in safe **Preview Only** mode or with **Save to Database** checked so real new cases immediately appear on the India Crime Map!
2. **Transparent Gatekeeper & Dedup Feedback:** Instead of silent magic, every uploaded file clearly shows *what happened* with color-coded badges:
   - **`Inserted`** (brand-new unique case — increments the 50-case auto-recluster counter!),
   - **`Enriched`** (matched an existing case on Layer 2/3 and upgraded its missing/low-confidence metadata!),
   - **`Duplicate Skipped`** (already in DB — shows which dedup layer caught it!),
   - **`Rejected (Non-Legal)`** (blocked in `<5ms` by the Indian Legal Authenticity Gatekeeper with a clear reason!).
3. **One-Click Demos:** Built-in **Allahabad High Court** and **Supreme Court** sample buttons let anyone test court-aware disambiguation and IPC ↔ BNS mapping in 1 click without even needing a PDF on hand!

---

## File-by-File Breakdown

- **`src/components/PdfExtractorStudio.tsx`**
  - **3-Mode Tab Bar:**
    1. **Upload Single PDF** (`POST /api/extract/pdf`) — drag-and-drop or file picker with optional `Save to DB` and `Use Ollama Tier-3` toggles.
    2. **Multi-PDF Batch (20)** (`POST /api/extract/batch`) — select up to 20 PDFs at once (`<= 10 MB` each), shows live upload summary cards (`Inserted`, `Enriched`, `Duplicates`, `Rejected Non-Legal`), and renders a clean per-file results table with court, state/district, crime label, and dedup/gatekeeper status badges!
    3. **Paste Judgment Text** (`POST /api/extract/text`) — paste any raw text or click the built-in **High Court** / **Supreme Court** demo buttons.
  - **Structured Result Inspector + Verification Mini-Map:**
    - Displays extracted court name, case title, parties, judgment date, crime categories, **IPC ↔ BNS 2023 crosswalk chips**, extraction tier provenance (`tier1_regex`, `tier2_spacy`, `tier3_ollama`), and confidence score.
    - Renders an embedded mini **Leaflet verification map** centered straight on the extracted district/city coordinates so you can visually verify the pin immediately!
  - **Live Auto-Cluster Counter Sync:**
    - Displays the updated `pending_new_cases / threshold` progress bar right after saving, and calls `onCaseSaved()` so `src/App.tsx` immediately refreshes the global top-bar case count!

---

## Real Issues We Hit (and How We Tackled Them!)

### 1. Showing Clean Errors When Non-Legal PDFs Get Rejected (`HTTP 422`)
- **What went wrong:** When the Legal Gatekeeper rejects a resume or grocery invoice, FastAPI returns a structured `422` object (`detail: { message, validation }`). Naive `error.message` stringifying showed `[object Object]`!
- **How we tackled it:** Updated `src/api/client.ts` and `PdfExtractorStudio.tsx` to unwrap structured FastAPI `detail.message` objects cleanly — displaying a clear red Gatekeeper callout explaining *why* the document didn't look like an Indian court judgment.

### 2. Balancing Instant Public Uploads With Database Hygiene
- **What went wrong:** Users love dropping a whole folder of PDFs at once, but allowing unbounded 500-file browser uploads would time out free cloud servers.
- **How we tackled it:** Set a sweet-spot public web batch limit of **20 PDFs / 10 MB each** (processed completely in-memory on Hugging Face Spaces with zero leftover temp files), while keeping `app/cli/ingest_pdfs.py` in `Legal_Backend` for researchers importing thousands of local PDFs!
