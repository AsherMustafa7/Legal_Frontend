import { useEffect, useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts'
import { FlaskConical, Play, Loader2, Award, GitCompare, Sparkles, Compass, Lock } from 'lucide-react'
import {
  api,
  type AutoClusterStatus,
  type ClusteringRunDTO,
  type ClusterProjectionResponse,
} from '../api/client'

const ALGO_COLORS: Record<string, string> = {
  kmeans: '#6366f1',
  gmm: '#10b981',
  lda: '#f59e0b',
  dbscan: '#f43f5e',
  bertopic: '#06b6d4',
}

const ALGO_LABELS: Record<string, string> = {
  kmeans: 'K-Means',
  gmm: 'GMM',
  lda: 'LDA',
  dbscan: 'DBSCAN',
  bertopic: 'BERTopic',
}

export default function ClusteringLab() {
  const [runs, setRuns] = useState<ClusteringRunDTO[]>([])
  const [scope, setScope] = useState<string>('supreme_court')
  const [loading, setLoading] = useState(true)
  const [runningExp, setRunningExp] = useState(false)
  const [expError, setExpError] = useState<string | null>(null)

  // Live experiment controls
  const [expScope, setExpScope] = useState<string>('high_court')
  const [expK, setExpK] = useState<number>(8)
  const [expMaxCases, setExpMaxCases] = useState<number>(500)
  const [expAlgos, setExpAlgos] = useState<string[]>(['kmeans', 'gmm', 'lda', 'dbscan'])
  const [adminKey, setAdminKey] = useState<string>('')
  const [autoStatus, setAutoStatus] = useState<AutoClusterStatus | null>(null)

  // 2D Cluster Embedding Scatter Plot
  const [projAlgo, setProjAlgo] = useState<string>('kmeans')
  const [projection, setProjection] = useState<ClusterProjectionResponse | null>(null)
  const [loadingProj, setLoadingProj] = useState<boolean>(false)

  const loadRuns = () => {
    setLoading(true)
    Promise.all([api.getClusteringRuns(), api.getAutoClusterStatus()])
      .then(([res, st]) => {
        setRuns(res.runs)
        setAutoStatus(st)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadRuns()
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoadingProj(true)
    api
      .getClusteringProjection({
        corpus_scope: scope,
        algorithm: projAlgo,
        k: expK,
        max_cases: 260,
      })
      .then((res) => {
        if (!cancelled) setProjection(res)
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoadingProj(false)
      })
    return () => {
      cancelled = true
    }
  }, [scope, projAlgo, expK])

  // Keep latest run per algorithm for the active corpus scope
  const scopedRuns = useMemo(() => {
    const filtered = runs.filter((r) => r.corpus_scope === scope)
    const latestByAlgo = new Map<string, ClusteringRunDTO>()
    for (const r of filtered) {
      if (!latestByAlgo.has(r.algorithm)) {
        latestByAlgo.set(r.algorithm, r)
      }
    }
    return Array.from(latestByAlgo.values()).sort(
      (a, b) => (b.silhouette_score ?? -1) - (a.silhouette_score ?? -1),
    )
  }, [runs, scope])

  const bestRun = scopedRuns[0] || null

  const pairwiseRows = useMemo(() => {
    const firstWithPairwise = scopedRuns.find(
      (r) => r.pairwise_metrics && Object.keys(r.pairwise_metrics).length > 0,
    )
    if (!firstWithPairwise) return []
    return Object.entries(firstWithPairwise.pairwise_metrics).map(([pair, vals]) => ({
      pair,
      ari: vals.ari ?? 0,
      nmi: vals.nmi ?? 0,
    }))
  }, [scopedRuns])

  const toggleAlgo = (algo: string) => {
    setExpAlgos((prev) =>
      prev.includes(algo) ? (prev.length > 1 ? prev.filter((a) => a !== algo) : prev) : [...prev, algo],
    )
  }

  const handleRunExperiment = async () => {
    setRunningExp(true)
    setExpError(null)
    try {
      await api.runClusteringExperiment(
        {
          corpus_scope: expScope,
          algorithms: expAlgos,
          k: expK,
          max_cases: expMaxCases,
        },
        adminKey.trim() || undefined,
      )
      setScope(expScope)
      loadRuns()
    } catch (err) {
      setExpError(err instanceof Error ? err.message : 'Clustering experiment failed')
    } finally {
      setRunningExp(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header + Corpus Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <FlaskConical className="w-4 h-4" />
            Comparative Unsupervised ML Research Lab
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            Clustering Algorithm Evaluation (SC vs High Courts)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Compare K-Means, GMM, LDA, and DBSCAN using Silhouette, Calinski-Harabasz, Davies-Bouldin,
            and Pairwise ARI/NMI agreement.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 self-start">
          {[
            { id: 'supreme_court', label: 'Supreme Court' },
            { id: 'high_court', label: 'High Courts' },
            { id: 'combined', label: 'Combined' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setScope(opt.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                scope === opt.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Threshold-Triggered Automatic ML Re-Clustering Progress Bar */}
      {autoStatus && (
        <section className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-white flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  autoStatus.is_clustering_running ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                }`}
              />
              Automatic Threshold ML Re-Clustering Queue
            </div>
            <div className="text-slate-300 font-mono">
              <strong className="text-indigo-300">{autoStatus.pending_new_cases}</strong> /{' '}
              {autoStatus.threshold} new unique cases ({autoStatus.progress_pct}%)
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.max(2, autoStatus.progress_pct)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Duplicates and non-legal PDFs are ignored. Once {autoStatus.threshold} new unique Indian
            judgments accumulate across uploads, K-Means, GMM, LDA, and DBSCAN automatically run in
            the background and stamp consensus labels onto cases.
          </p>
        </section>
      )}

      {/* Live Experiment Runner */}
      <section className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Run Live Comparative Clustering Experiment
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Execute TF-IDF + SVD clustering live on the database, stamp per-case consensus labels,
              and recompute Silhouette, CH, DB, and Pairwise ARI/NMI scores.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start">
            {autoStatus?.admin_key_required && (
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Admin key…"
                  className="bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-100 w-36"
                />
              </div>
            )}
            <button
              onClick={handleRunExperiment}
              disabled={runningExp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
            >
              {runningExp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {runningExp ? 'Running Algorithms…' : 'Run Experiment'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1 font-medium">Target Corpus</label>
            <select
              value={expScope}
              onChange={(e) => setExpScope(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
            >
              <option value="high_court">High Courts</option>
              <option value="supreme_court">Supreme Court</option>
              <option value="combined">Combined (SC + HC)</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400 block mb-1 font-medium">Clusters / Topics (K)</label>
            <input
              type="number"
              min={2}
              max={25}
              value={expK}
              onChange={(e) => setExpK(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1 font-medium">Sample Size</label>
            <input
              type="number"
              min={100}
              max={2500}
              step={100}
              value={expMaxCases}
              onChange={(e) => setExpMaxCases(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1 font-medium">Algorithms</label>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['kmeans', 'gmm', 'lda', 'dbscan'].map((a) => {
                const active = expAlgos.includes(a)
                return (
                  <button
                    key={a}
                    onClick={() => toggleAlgo(a)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-all ${
                      active
                        ? 'text-white border-white/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800'
                    }`}
                    style={active ? { backgroundColor: ALGO_COLORS[a] } : undefined}
                  >
                    {ALGO_LABELS[a]}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        {expError && (
          <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-200">
            {expError}
          </div>
        )}
      </section>

      {loading ? (
        <div className="py-16 text-center text-slate-400">Loading clustering benchmarks…</div>
      ) : scopedRuns.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400 text-sm">
          No runs stored for <strong>{scope}</strong> yet — click <strong>Run Experiment</strong> above
          to generate a live comparison!
        </div>
      ) : (
        <>
          {/* Winner Banner */}
          {bestRun && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-slate-900 to-emerald-950/50 border border-indigo-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-300">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                    Top Performer on {scope.replace('_', ' ')} ({bestRun.num_cases.toLocaleString()} cases)
                  </div>
                  <div className="text-base font-bold text-white mt-0.5">
                    {ALGO_LABELS[bestRun.algorithm] || bestRun.algorithm.toUpperCase()} — Silhouette{' '}
                    <span className="text-emerald-400 font-mono">
                      {bestRun.silhouette_score?.toFixed(4) ?? 'N/A'}
                    </span>{' '}
                    across {bestRun.num_clusters} clusters
                  </div>
                  {bestRun.notes && <p className="text-xs text-slate-300 mt-1">{bestRun.notes}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Metric Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Silhouette Score (Higher = Better) */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-1">Silhouette Score (Higher is Better)</h3>
              <p className="text-xs text-slate-400 mb-4">
                Measures intra-cluster cohesion vs inter-cluster separation across legal texts.
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={scopedRuns.map((r) => ({
                      name: ALGO_LABELS[r.algorithm] || r.algorithm,
                      algo: r.algorithm,
                      silhouette: r.silhouette_score ?? 0,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="silhouette" radius={[8, 8, 0, 0]}>
                      {scopedRuns.map((r) => (
                        <Cell key={r.id} fill={ALGO_COLORS[r.algorithm] || '#6366f1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Calinski-Harabasz vs Davies-Bouldin */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-1">
                Calinski-Harabasz (↑) & Davies-Bouldin (↓)
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Higher Calinski-Harabasz indicates dense, well-separated clusters; lower Davies-Bouldin
                indicates less overlap.
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={scopedRuns.map((r) => ({
                      name: ALGO_LABELS[r.algorithm] || r.algorithm,
                      CH: r.calinski_harabasz ?? 0,
                      DB: r.davies_bouldin ?? 0,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="CH" name="Calinski-Harabasz" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="DB" name="Davies-Bouldin" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">Detailed Benchmark Matrix</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/70 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Algorithm</th>
                    <th className="px-4 py-3">Cases</th>
                    <th className="px-4 py-3">Clusters</th>
                    <th className="px-4 py-3">Silhouette (↑)</th>
                    <th className="px-4 py-3">Calinski-Harabasz (↑)</th>
                    <th className="px-4 py-3">Davies-Bouldin (↓)</th>
                    <th className="px-4 py-3">Label Coverage</th>
                    <th className="px-4 py-3">Qualitative Finding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {scopedRuns.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-bold text-white flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: ALGO_COLORS[r.algorithm] || '#6366f1' }}
                        />
                        {ALGO_LABELS[r.algorithm] || r.algorithm}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {r.num_cases.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">{r.num_clusters}</td>
                      <td className="px-4 py-3 font-mono text-emerald-300 font-semibold">
                        {r.silhouette_score != null ? r.silhouette_score.toFixed(4) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-sky-300">
                        {r.calinski_harabasz != null ? r.calinski_harabasz.toFixed(2) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-amber-300">
                        {r.davies_bouldin != null ? r.davies_bouldin.toFixed(3) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-200">
                        {r.label_coverage_pct != null ? `${r.label_coverage_pct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-400 max-w-md">{r.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pairwise ARI / NMI Agreement */}
          {pairwiseRows.length > 0 && (
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-center gap-2 mb-1">
                <GitCompare className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Pairwise Algorithm Agreement (ARI & NMI)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                Adjusted Rand Index (ARI) and Normalized Mutual Information (NMI) verify whether
                independent clustering algorithms discover consistent crime groupings.
              </p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pairwiseRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="pair" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 1]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="ari" name="Adjusted Rand Index (ARI)" fill="#818cf8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="nmi" name="Normalized Mutual Info (NMI)" fill="#34d399" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* 2D Interactive Cluster Projection Scatter Plot */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-sky-400" />
                  2D Legal Embedding Cluster Map
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Interactive 2D projection ({projection?.embedding_method || 'TF-IDF + SVD-2D'}) of{' '}
                  {projection?.num_points || 0} judgments colored by crime category. Hover any point
                  to inspect its case title and assigned cluster.
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start">
                {['kmeans', 'gmm', 'lda', 'dbscan'].map((a) => (
                  <button
                    key={a}
                    onClick={() => setProjAlgo(a)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      projAlgo === a
                        ? 'text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    style={projAlgo === a ? { backgroundColor: ALGO_COLORS[a] } : undefined}
                  >
                    {ALGO_LABELS[a]}
                  </button>
                ))}
              </div>
            </div>

            {loadingProj ? (
              <div className="h-72 flex items-center justify-center text-xs text-slate-400 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Projecting judgment embeddings to 2D…
              </div>
            ) : projection && projection.points.length > 0 ? (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" dataKey="x" name="Dim 1" stroke="#64748b" fontSize={11} />
                    <YAxis type="number" dataKey="y" name="Dim 2" stroke="#64748b" fontSize={11} />
                    <ZAxis range={[45, 45]} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3', stroke: '#475569' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null
                        const p = payload[0].payload
                        return (
                          <div className="p-2.5 rounded-xl bg-slate-950/95 border border-slate-700 text-xs max-w-xs shadow-xl space-y-1">
                            <div className="font-bold text-white leading-snug">{p.case_title}</div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block"
                                style={{ backgroundColor: p.color }}
                              />
                              <span className="text-slate-200 font-semibold">
                                {p.primary_crime_display}
                              </span>
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              Cluster #{p.cluster_id} ({p.cluster_label}) · {p.court_level}
                              {p.state ? ` · ${p.state}` : ''}
                            </div>
                          </div>
                        )
                      }}
                    />
                    <Scatter data={projection.points} fill="#6366f1">
                      {projection.points.map((pt) => (
                        <Cell key={pt.id} fill={pt.color} fillOpacity={0.85} />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-60 flex items-center justify-center text-xs text-slate-500">
                No projection points available.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
