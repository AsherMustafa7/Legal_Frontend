import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts'
import {
  BarChart3,
  Landmark,
  MapPin,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { api, type FiltersMetadata, type RegionalInsightsResponse } from '../api/client'

interface PolicyInsightsProps {
  filtersMeta: FiltersMetadata | null
}

export default function PolicyInsights({ filtersMeta }: PolicyInsightsProps) {
  const [courtLevel, setCourtLevel] = useState<string>('all')
  const [selectedState, setSelectedState] = useState<string>('all')
  const [stateMetric, setStateMetric] = useState<'raw' | 'per_capita'>('raw')
  const [data, setData] = useState<RegionalInsightsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .getRegionalInsights(courtLevel, selectedState)
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [courtLevel, selectedState])

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4" />
            Lawmaker & Legislative Visual Intelligence
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            Regional Crime Prominence & Policy Briefs
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Identify which crime categories and IPC provisions dominate each Indian state so lawmakers
            can target region-specific legal reforms and enforcement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={courtLevel}
            onChange={(e) => setCourtLevel(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
          >
            <option value="all">All Court Levels</option>
            <option value="Supreme Court">Supreme Court Only</option>
            <option value="High Court">High Courts Only</option>
          </select>

          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
          >
            <option value="all">All India (36 States & UTs)</option>
            {(filtersMeta?.states || []).map((st) => (
              <option key={st.name} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading || !data ? (
        <div className="py-20 text-center text-slate-400">Computing regional policy analytics…</div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Total Analyzed Filings</span>
                <Scale className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="text-2xl font-extrabold text-white">
                {data.total_cases.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Supreme Court</span>
                <Landmark className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-2xl font-extrabold text-sky-300">
                {data.supreme_court_cases.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>High Courts</span>
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-300">
                {data.high_court_cases.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>States & UTs Covered</span>
                <MapPin className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-2xl font-extrabold text-rose-300">{data.states_covered}</div>
            </div>
          </div>

          {/* Actionable Regional Legislative Briefs */}
          {data.policy_recommendations.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                Automated State Legislative Focus Briefs
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.policy_recommendations.map((rec) => (
                  <div
                    key={rec.state}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">{rec.state}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-950/70 text-rose-300 border border-rose-800/60">
                        {rec.dominant_crime_display} · {rec.share_pct}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{rec.insight}</p>
                    {rec.top_ipc.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {rec.top_ipc.map((sec) => (
                          <span
                            key={sec}
                            className="px-2 py-0.5 rounded font-mono text-[11px] bg-amber-950/50 text-amber-300 border border-amber-800/40"
                          >
                            {sec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Charts Grid 1: Top States (SC vs HC) & Top Crime Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-start justify-between gap-2 mb-1">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {stateMetric === 'raw'
                      ? 'Top States by Case Volume (SC vs HC)'
                      : 'Top States Normalized per 10M Population'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {stateMetric === 'raw'
                      ? "Highlights raw jurisdictional volume across India's judicial tiers."
                      : 'Adjusts for state population to reveal true per-capita filing intensity.'}
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 shrink-0 text-[11px]">
                  <button
                    onClick={() => setStateMetric('raw')}
                    className={`px-2 py-1 rounded-md font-semibold ${
                      stateMetric === 'raw' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    Raw
                  </button>
                  <button
                    onClick={() => setStateMetric('per_capita')}
                    className={`px-2 py-1 rounded-md font-semibold ${
                      stateMetric === 'per_capita' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    Per 10M
                  </button>
                </div>
              </div>
              <div className="h-72 mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  {stateMetric === 'raw' ? (
                    <BarChart
                      data={data.top_states.slice(0, 12)}
                      layout="vertical"
                      margin={{ left: 20, right: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                      <YAxis
                        type="category"
                        dataKey="state"
                        width={110}
                        stroke="#cbd5e1"
                        fontSize={11}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="supreme_court_count" stackId="a" name="Supreme Court" fill="#38bdf8" />
                      <Bar
                        dataKey="high_court_count"
                        stackId="a"
                        name="High Court"
                        fill="#10b981"
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  ) : (
                    <BarChart
                      data={[...data.top_states]
                        .filter((s) => (s.cases_per_10m ?? 0) > 0)
                        .sort((a, b) => (b.cases_per_10m ?? 0) - (a.cases_per_10m ?? 0))
                        .slice(0, 12)}
                      layout="vertical"
                      margin={{ left: 20, right: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                      <YAxis
                        type="category"
                        dataKey="state"
                        width={110}
                        stroke="#cbd5e1"
                        fontSize={11}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="cases_per_10m"
                        name="Cases per 10M Pop."
                        fill="#a855f7"
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-1">
                Most Prominent Crime Categories
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Color-coded to match the interactive India Crime Map legend.
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.top_crimes.slice(0, 10)}
                    layout="vertical"
                    margin={{ left: 20, right: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={145}
                      stroke="#cbd5e1"
                      fontSize={11}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Cases" radius={[0, 6, 6, 0]}>
                      {data.top_crimes.slice(0, 10).map((entry) => (
                        <Cell key={entry.slug} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Grid 2: Top IPC Sections & Yearly Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-1">
                Most Frequently Cited IPC Sections (with BNS 2023 Equivalents)
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Substantive Indian Penal Code provisions mapped to the Bharatiya Nyaya Sanhita (2023).
              </p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.top_ipc_sections.slice(0, 12)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="section" stroke="#94a3b8" fontSize={10} angle={-25} textAnchor="end" height={50} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Citations" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {data.top_ipc_sections
                  .filter((s) => s.bns)
                  .slice(0, 6)
                  .map((s) => (
                    <span
                      key={s.section}
                      className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300"
                      title={s.offence || undefined}
                    >
                      <span className="text-amber-300">{s.section}</span> →{' '}
                      <span className="text-emerald-300">{s.bns}</span>
                    </span>
                  ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-1">
                Multi-Year Judicial Filing Trend (1980–2025)
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Longitudinal volume of extracted Supreme Court & High Court judgments.
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.yearly_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="year" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Area
                      type="monotone"
                      dataKey="supreme_court"
                      name="Supreme Court"
                      stroke="#38bdf8"
                      fill="#38bdf8"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="high_court"
                      name="High Court"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.25}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
