import { useEffect, useState } from 'react'
import {
  X,
  MapPin,
  Scale,
  Calendar,
  FileText,
  ShieldAlert,
  Sparkles,
  BookOpen,
  Layers,
} from 'lucide-react'
import { api, type CaseDetail } from '../api/client'

interface CaseDetailDrawerProps {
  caseId: number | null
  onClose: () => void
}

export default function CaseDetailDrawer({ caseId, onClose }: CaseDetailDrawerProps) {
  const [detail, setDetail] = useState<CaseDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (caseId == null) {
      setDetail(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    api
      .getCaseDetail(caseId)
      .then((res) => {
        if (!cancelled) setDetail(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load case')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [caseId])

  if (caseId == null) return null

  return (
    <div className="fixed inset-y-0 right-0 z-[1200] w-full max-w-lg bg-slate-900/95 backdrop-blur-xl border-l border-slate-700/80 shadow-2xl flex flex-col">
      <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            {detail && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: detail.color }}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {detail.primary_crime_display}
              </span>
            )}
            {detail && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                {detail.court_level}
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-slate-100 leading-snug">
            {loading ? 'Loading case details…' : detail?.case_title || `Case #${caseId}`}
          </h3>
          {detail?.file_name && (
            <p className="text-xs text-slate-400 font-mono truncate mt-0.5">{detail.file_name}</p>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label="Close case details"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
        {loading && (
          <div className="py-12 text-center text-slate-400">Fetching structured judgment record…</div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-200">{error}</div>
        )}

        {detail && !loading && (
          <>
            {/* Court & Date */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <Scale className="w-3.5 h-3.5 text-indigo-400" />
                  Court
                </div>
                <div className="font-medium text-slate-100 text-xs leading-relaxed">
                  {detail.court_name || detail.court_level}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  Judgment Date
                </div>
                <div className="font-medium text-slate-100 text-xs">
                  {detail.judgment_date || (detail.judgment_year ? String(detail.judgment_year) : 'Not specified')}
                </div>
              </div>
            </div>

            {/* Parties */}
            {(detail.petitioner || detail.respondent) && (
              <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Parties</div>
                {detail.petitioner && (
                  <div className="text-xs">
                    <span className="text-slate-400">Petitioner: </span>
                    <span className="text-slate-100 font-medium">{detail.petitioner}</span>
                  </div>
                )}
                {detail.respondent && (
                  <div className="text-xs">
                    <span className="text-slate-400">Respondent: </span>
                    <span className="text-slate-100 font-medium">{detail.respondent}</span>
                  </div>
                )}
              </div>
            )}

            {/* Court-Aware Location Provenance */}
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <MapPin className="w-3.5 h-3.5" />
                  Court-Aware Geospatial Resolution
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-800/60">
                  {detail.geo_precision}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-900/70 rounded-lg p-2">
                  <div className="text-slate-400 text-[11px]">State</div>
                  <div className="font-semibold text-slate-100">{detail.state || '—'}</div>
                </div>
                <div className="bg-slate-900/70 rounded-lg p-2">
                  <div className="text-slate-400 text-[11px]">District</div>
                  <div className="font-semibold text-slate-100">{detail.district || '—'}</div>
                </div>
                <div className="bg-slate-900/70 rounded-lg p-2">
                  <div className="text-slate-400 text-[11px]">City</div>
                  <div className="font-semibold text-slate-100">{detail.city || '—'}</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <span>
                  Method: <code className="text-slate-200">{detail.location_method || 'gazetteer'}</code>
                </span>
                <span>
                  Confidence:{' '}
                  <strong className="text-emerald-300">
                    {Math.round((detail.location_confidence || 0) * 100)}%
                  </strong>
                </span>
              </div>
              {detail.latitude != null && detail.longitude != null && (
                <div className="text-[11px] font-mono text-slate-400">
                  Coords: {detail.latitude.toFixed(4)}° N, {detail.longitude.toFixed(4)}° E
                </div>
              )}
              {detail.location_context && (
                <div className="text-xs italic text-slate-300 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 leading-relaxed">
                  “{detail.location_context}”
                </div>
              )}
            </div>

            {/* Crime Labels & IPC Sections */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                  Detected Crime Labels ({detail.crime_labels.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {detail.crime_labels.length > 0 ? (
                    detail.crime_labels.map((lbl) => (
                      <span
                        key={lbl}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700"
                      >
                        {lbl.replace(/_/g, ' ')}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">No seed crime labels matched</span>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  IPC Sections & BNS 2023 Crosswalk ({detail.ipc_sections.length})
                </div>
                {detail.ipc_bns_mappings && detail.ipc_bns_mappings.length > 0 && (
                  <div className="space-y-1.5 mb-2.5">
                    {detail.ipc_bns_mappings.map((m) => (
                      <div
                        key={m.ipc}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-950/30 border border-amber-800/40 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-mono shrink-0">
                          <span className="text-amber-300 font-semibold">IPC §{m.ipc}</span>
                          <span className="text-slate-500">→</span>
                          <span className="text-emerald-300 font-semibold">BNS §{m.bns}</span>
                        </div>
                        <span className="text-slate-300 text-[11px] truncate text-right">
                          {m.offence}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {detail.ipc_sections.length > 0 ? (
                    detail.ipc_sections.map((sec) => (
                      <span
                        key={sec}
                        className="px-2 py-0.5 rounded font-mono text-xs bg-amber-950/50 text-amber-300 border border-amber-800/50"
                      >
                        §{sec}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">None extracted</span>
                  )}
                </div>
              </div>

              {detail.acts.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    Referenced Statutes & Acts
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.acts.map((act) => (
                      <span
                        key={act}
                        className="px-2.5 py-0.5 rounded text-xs bg-sky-950/50 text-sky-200 border border-sky-800/50"
                      >
                        {act}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(detail.consensus_label || detail.cluster_kmeans || detail.cluster_gmm) && (
                <div className="p-3.5 rounded-xl bg-indigo-950/35 border border-indigo-800/50 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-indigo-300">
                      ML Clustering Consensus
                    </span>
                    {detail.consensus_label && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white font-semibold text-[11px]">
                        {detail.consensus_label.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                    {detail.cluster_kmeans && (
                      <div>
                        <span className="text-slate-400">K-Means:</span>{' '}
                        {detail.cluster_kmeans.replace(/_/g, ' ')}
                      </div>
                    )}
                    {detail.cluster_gmm && (
                      <div>
                        <span className="text-slate-400">GMM:</span>{' '}
                        {detail.cluster_gmm.replace(/_/g, ' ')}
                      </div>
                    )}
                    {detail.cluster_lda && (
                      <div>
                        <span className="text-slate-400">LDA:</span>{' '}
                        {detail.cluster_lda.replace(/_/g, ' ')}
                      </div>
                    )}
                    {detail.cluster_dbscan && (
                      <div>
                        <span className="text-slate-400">DBSCAN:</span>{' '}
                        {detail.cluster_dbscan.replace(/_/g, ' ')}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Judgment Summary */}
            {detail.summary && (
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  Judgment Excerpt
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto">
                  {detail.summary}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
