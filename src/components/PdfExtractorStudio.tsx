import { useState, type ChangeEvent } from 'react'
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet'
import {
  FileUp,
  FileText,
  Sparkles,
  MapPin,
  Scale,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Cpu,
  BookOpen,
  Layers,
  FolderUp,
  ShieldCheck,
} from 'lucide-react'
import { api, type BatchUploadResult, type ExtractionResult } from '../api/client'

interface PdfExtractorStudioProps {
  ollamaAvailable: boolean
  onCaseSaved: () => void
}

const SAMPLE_HC_TEXT = `IN THE HIGH COURT OF JUDICATURE AT ALLAHABAD
Criminal Appeal No. 412 of 2023
Ramesh Kumar vs State of U.P.
Dated: 14 March 2023

JUDGMENT:
The appellant was convicted under Section 302 and Section 120B of the Indian Penal Code (IPC) for murder and criminal conspiracy arising out of FIR registered at Police Station Kotwali, District Hamirpur. Notice how 'Hamirpur' exists in both Uttar Pradesh and Himachal Pradesh, yet the Allahabad High Court jurisdiction strictly disambiguates this case to Hamirpur, Uttar Pradesh.`

const SAMPLE_SC_TEXT = `IN THE SUPREME COURT OF INDIA
Criminal Appeal No. 982 of 2022
Arjun Deshmukh vs State of Maharashtra
Date: 19 August 2022

JUDGMENT:
This appeal arises from the judgment and order passed by the High Court of Bombay affirming conviction under Section 420 IPC, Section 406 IPC, and the Prevention of Money Laundering Act (PMLA) for financial cheating and corporate fraud committed in Pune district.`

export default function PdfExtractorStudio({
  ollamaAvailable,
  onCaseSaved,
}: PdfExtractorStudioProps) {
  const [mode, setMode] = useState<'pdf' | 'batch' | 'text'>('pdf')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [batchFiles, setBatchFiles] = useState<File[]>([])
  const [rawText, setRawText] = useState<string>('')
  const [fileName, setFileName] = useState<string>('judgment_excerpt.txt')
  const [useOllama, setUseOllama] = useState<boolean>(true)
  const [saveToDb, setSaveToDb] = useState<boolean>(true)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ExtractionResult | null>(null)
  const [batchResult, setBatchResult] = useState<BatchUploadResult | null>(null)

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null
    setSelectedFile(f)
    setError(null)
  }

  const handleBatchFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files || []).slice(0, 20)
    setBatchFiles(list)
    setError(null)
  }

  const runExtraction = async () => {
    setError(null)
    setLoading(true)
    try {
      if (mode === 'batch') {
        if (batchFiles.length === 0) {
          throw new Error('Please choose between 1 and 20 Indian court .pdf files.')
        }
        const bres = await api.extractBatchPdfs(batchFiles, saveToDb)
        setBatchResult(bres)
        setResult(null)
        if (bres.summary.inserted > 0 || bres.summary.enriched > 0) {
          onCaseSaved()
        }
        return
      }

      let res: ExtractionResult
      if (mode === 'pdf') {
        if (!selectedFile) {
          throw new Error('Please choose a .pdf court judgment first.')
        }
        res = await api.extractPdf(selectedFile, useOllama, saveToDb)
      } else {
        if (rawText.trim().length < 20) {
          throw new Error('Please paste at least 20 characters of judgment text.')
        }
        res = await api.extractText({
          text: rawText,
          file_name: fileName || 'pasted_judgment.txt',
          use_ollama: useOllama,
          save_to_db: saveToDb,
        })
      }
      setBatchResult(null)
      setResult(res)
      if (res.saved_case_id) {
        onCaseSaved()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed')
    } finally {
      setLoading(false)
    }
  }

  const loadSample = (kind: 'hc' | 'sc') => {
    setMode('text')
    if (kind === 'hc') {
      setRawText(SAMPLE_HC_TEXT)
      setFileName('Ramesh_Kumar_vs_State_of_UP_Allahabad_HC.txt')
    } else {
      setRawText(SAMPLE_SC_TEXT)
      setFileName('Arjun_Deshmukh_vs_State_of_Maharashtra_SC.txt')
    }
    setError(null)
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div>
        <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" />
          3-Tier Court-Aware Legal Extraction Pipeline
        </div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">
          Live PDF & Judgment Extraction Studio
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Upload any Indian High Court or Supreme Court PDF (or paste text) to test Tier-1 Regex +
          Court-Jurisdiction Disambiguation, Tier-2 spaCy NER, and optional Tier-3 Ollama LLM fallback.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Input Panel */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 self-start">
          {/* Mode Toggle */}
          <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setMode('pdf')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                mode === 'pdf' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              Single PDF
            </button>
            <button
              onClick={() => setMode('batch')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                mode === 'batch' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FolderUp className="w-3.5 h-3.5" />
              Multi-PDF (20)
            </button>
            <button
              onClick={() => setMode('text')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                mode === 'text' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Paste Text
            </button>
          </div>

          {/* Quick Demo Buttons */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              One-Click Disambiguation Demos
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => loadSample('hc')}
                className="p-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
              >
                <div className="text-xs font-bold text-emerald-300">High Court Demo</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Allahabad HC → Hamirpur, UP
                </div>
              </button>
              <button
                onClick={() => loadSample('sc')}
                className="p-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
              >
                <div className="text-xs font-bold text-indigo-300">Supreme Court Demo</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Appealed Bombay HC → Pune, MH
                </div>
              </button>
            </div>
          </div>

          {/* Input Body */}
          {mode === 'pdf' ? (
            <label className="block border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-2xl p-8 text-center cursor-pointer bg-slate-950/60 transition-colors">
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <FileUp className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
              <div className="text-sm font-semibold text-slate-200">
                {selectedFile ? selectedFile.name : 'Click to select an Indian Court PDF'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB ready · Legal Gatekeeper + 3-Layer Dedup active`
                  : 'Max 10 MB · Parsed in memory (zero raw PDFs kept on disk)'}
              </div>
            </label>
          ) : mode === 'batch' ? (
            <label className="block border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-8 text-center cursor-pointer bg-slate-950/60 transition-colors">
              <input
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleBatchFilesChange}
                className="hidden"
              />
              <FolderUp className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <div className="text-sm font-semibold text-slate-200">
                {batchFiles.length > 0
                  ? `${batchFiles.length} PDF file(s) selected`
                  : 'Select up to 20 Indian Court PDFs at once'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Automatically rejects non-legal PDFs, skips duplicates, and queues ML re-clustering
                once threshold is reached.
              </div>
            </label>
          ) : (
            <div className="space-y-2.5">
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Document name…"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono"
              />
              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste Indian Supreme Court or High Court judgment text here…"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {/* Options */}
          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 cursor-pointer">
              <span className="flex items-center gap-2 text-slate-200">
                <Cpu className="w-4 h-4 text-sky-400" />
                <span>
                  Enable Tier-3 Ollama Fallback{' '}
                  <span className="text-slate-500">
                    ({ollamaAvailable ? 'Online' : 'Offline — auto-skips'})
                  </span>
                </span>
              </span>
              <input
                type="checkbox"
                checked={useOllama}
                onChange={(e) => setUseOllama(e.target.checked)}
                className="accent-indigo-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 cursor-pointer">
              <span className="text-slate-200">Save extracted case to SQLite map database</span>
              <input
                type="checkbox"
                checked={saveToDb}
                onChange={(e) => setSaveToDb(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-200">
              {error}
            </div>
          )}

          <button
            onClick={runExtraction}
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Extracting Entities & Disambiguating…' : 'Run 3-Tier Extraction'}
          </button>
        </div>

        {/* Right Extraction Result Panel */}
        <div className="lg:col-span-7 space-y-4">
          {batchResult ? (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  Batch Upload Report ({batchResult.summary.total_uploaded} PDFs)
                </h3>
                {batchResult.batch_id && (
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    Batch #{batchResult.batch_id}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-800/50">
                  <div className="text-lg font-extrabold text-emerald-300">
                    {batchResult.summary.inserted}
                  </div>
                  <div className="text-[11px] text-slate-400">New Unique</div>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-950/50 border border-sky-800/50">
                  <div className="text-lg font-extrabold text-sky-300">
                    {batchResult.summary.enriched}
                  </div>
                  <div className="text-[11px] text-slate-400">Enriched</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-800/50">
                  <div className="text-lg font-extrabold text-amber-300">
                    {batchResult.summary.duplicates_skipped}
                  </div>
                  <div className="text-[11px] text-slate-400">Duplicates</div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/50">
                  <div className="text-lg font-extrabold text-rose-300">
                    {batchResult.summary.rejected_non_legal}
                  </div>
                  <div className="text-[11px] text-slate-400">Non-Legal</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-extrabold text-slate-300">
                    {batchResult.summary.failed}
                  </div>
                  <div className="text-[11px] text-slate-400">Failed</div>
                </div>
              </div>

              {/* Live Auto-Clustering Counter */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">
                    Auto ML Clustering Threshold Progress
                  </span>
                  <span className="font-mono text-indigo-300">
                    {batchResult.auto_cluster_status.pending_new_cases} /{' '}
                    {batchResult.auto_cluster_status.threshold} new cases
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                    style={{ width: `${Math.max(3, batchResult.auto_cluster_status.progress_pct)}%` }}
                  />
                </div>
                {batchResult.auto_cluster_status.recluster_triggered && (
                  <div className="text-emerald-300 text-[11px] font-semibold">
                    Threshold reached! Background K-Means / GMM / LDA / DBSCAN re-clustering started.
                  </div>
                )}
              </div>

              {/* Per-file Status List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60 text-xs">
                {batchResult.items.map((it, idx) => (
                  <div key={`${it.file_name}-${idx}`} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100 truncate">{it.file_name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {it.reason
                          ? it.reason
                          : [it.court_name, it.district, it.state, it.primary_crime_display]
                              .filter(Boolean)
                              .join(' · ')}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 uppercase ${
                        it.status === 'inserted'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : it.status === 'enriched'
                            ? 'bg-sky-950 text-sky-300 border border-sky-800'
                            : it.status === 'duplicate_skipped'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : it.status === 'rejected_non_legal'
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {it.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : !result ? (
            <div className="h-full min-h-[420px] rounded-2xl bg-slate-900/50 border border-dashed border-slate-800 flex flex-col items-center justify-center p-10 text-center">
              <Scale className="w-10 h-10 text-slate-700 mb-3" />
              <div className="text-sm font-semibold text-slate-300">
                Upload a PDF or pick a one-click demo to inspect live extraction
              </div>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                See how High Court jurisdiction state-scoping prevents Indian place-name ambiguity
                and resolves exact map coordinates.
              </p>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
              {/* Top Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: result.color }}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {result.primary_crime_display}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700">
                    {result.court_level}
                  </span>
                  {result.saved_case_id && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        result.dedup_action === 'duplicate_skipped'
                          ? 'bg-amber-950/70 text-amber-300 border-amber-700'
                          : result.dedup_action === 'enriched'
                            ? 'bg-sky-950/70 text-sky-300 border-sky-700'
                            : 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {result.dedup_action === 'duplicate_skipped'
                        ? `Duplicate Skipped (Case #${result.saved_case_id} via ${result.dedup_match_layer})`
                        : result.dedup_action === 'enriched'
                          ? `Enriched Case #${result.saved_case_id} (via ${result.dedup_match_layer})`
                          : `Saved New Case #${result.saved_case_id}`}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {result.extraction_tiers.map((tier) => (
                    <span
                      key={tier}
                      className="px-2 py-0.5 rounded bg-indigo-950/70 border border-indigo-800/60 text-[10px] font-mono text-indigo-200"
                    >
                      {tier}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">{result.case_title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {result.court_name}
                  {result.judgment_date ? ` · ${result.judgment_date}` : ''}
                </p>
              </div>

              {/* Location Disambiguation + Mini Map */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                      <MapPin className="w-3.5 h-3.5" />
                      Resolved Location
                    </span>
                    <span className="font-mono text-emerald-300">
                      {Math.round(result.location.confidence * 100)}% conf
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div>
                      <span className="text-slate-400">State: </span>
                      <strong className="text-white">{result.location.state || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">District: </span>
                      <strong className="text-white">{result.location.district || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">City: </span>
                      <strong className="text-white">{result.location.city || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Strategy: </span>
                      <code className="text-indigo-300">{result.location.method}</code>
                    </div>
                    {result.court_jurisdiction_states.length > 0 && (
                      <div>
                        <span className="text-slate-400">Court Jurisdiction Priority: </span>
                        <span className="text-emerald-200">
                          {result.court_jurisdiction_states.join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                  {result.location.context && (
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] italic text-slate-300">
                      “{result.location.context}”
                    </div>
                  )}
                </div>

                <div className="h-52 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                  {result.location.latitude != null && result.location.longitude != null ? (
                    <MapContainer
                      key={`${result.location.latitude}-${result.location.longitude}`}
                      center={[result.location.latitude, result.location.longitude]}
                      zoom={7}
                      zoomControl={false}
                      className="w-full h-full"
                    >
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}" />
                      <TileLayer
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
                        opacity={0.75}
                      />
                      <CircleMarker
                        center={[result.location.latitude, result.location.longitude]}
                        radius={10}
                        pathOptions={{
                          color: '#ffffff',
                          weight: 2,
                          fillColor: result.color,
                          fillOpacity: 0.9,
                        }}
                      />
                    </MapContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500">
                      No coordinates resolved
                    </div>
                  )}
                </div>
              </div>

              {/* Labels, IPC, Acts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="font-semibold text-slate-400 uppercase text-[11px] flex items-center gap-1.5 mb-2">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    IPC ↔ BNS 2023 Sections & Crime Labels
                  </div>
                  {result.ipc_bns_mappings && result.ipc_bns_mappings.length > 0 && (
                    <div className="space-y-1 mb-2.5">
                      {result.ipc_bns_mappings.map((m) => (
                        <div
                          key={m.ipc}
                          className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-amber-950/30 border border-amber-800/40 text-[11px]"
                        >
                          <span className="font-mono shrink-0">
                            <span className="text-amber-300 font-semibold">IPC §{m.ipc}</span>
                            <span className="text-slate-500 mx-1">→</span>
                            <span className="text-emerald-300 font-semibold">BNS §{m.bns}</span>
                          </span>
                          <span className="text-slate-300 truncate">{m.offence}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {result.ipc_sections.length > 0 ? (
                      result.ipc_sections.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded font-mono bg-amber-950/60 text-amber-300 border border-amber-800/50"
                        >
                          IPC §{s}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500">No IPC/BNS sections</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.crime_labels.map((l) => (
                      <span
                        key={l}
                        className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700"
                      >
                        {l.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="font-semibold text-slate-400 uppercase text-[11px] flex items-center gap-1.5 mb-2">
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    Canonical Acts & Entities
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {result.acts.length > 0 ? (
                      result.acts.map((a) => (
                        <span
                          key={a}
                          className="px-2 py-0.5 rounded bg-sky-950/60 text-sky-200 border border-sky-800/50"
                        >
                          {a}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500">No Acts detected</span>
                    )}
                  </div>
                  {result.entities.gpes.length > 0 && (
                    <div className="text-[11px] text-slate-400">
                      NER GPEs: <span className="text-slate-200">{result.entities.gpes.join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
