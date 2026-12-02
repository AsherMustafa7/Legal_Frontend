import { useEffect, useState } from 'react'
import {
  Map,
  FlaskConical,
  FileUp,
  BarChart3,
  Scale,
  Database,
  Cpu,
} from 'lucide-react'
import { api, type FiltersMetadata } from './api/client'
import IndiaCrimeMap from './components/IndiaCrimeMap'
import ClusteringLab from './components/ClusteringLab'
import PdfExtractorStudio from './components/PdfExtractorStudio'
import PolicyInsights from './components/PolicyInsights'

type TabId = 'map' | 'clustering' | 'extractor' | 'insights'

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('map')
  const [filtersMeta, setFiltersMeta] = useState<FiltersMetadata | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  const refreshMetadata = () => {
    api
      .getFiltersMetadata()
      .then((res) => {
        setFiltersMeta(res)
        setApiError(null)
      })
      .catch((err) => {
        setApiError(err instanceof Error ? err.message : 'Unable to reach Legal_Backend API')
      })
  }

  useEffect(() => {
    refreshMetadata()
  }, [])

  const navItems: { id: TabId; label: string; icon: typeof Map }[] = [
    { id: 'map', label: 'India Crime Map', icon: Map },
    { id: 'clustering', label: 'Clustering Lab', icon: FlaskConical },
    { id: 'extractor', label: 'PDF Extractor', icon: FileUp },
    { id: 'insights', label: 'Policy Insights', icon: BarChart3 },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-[1000]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Scale className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight text-white leading-none">
              NyayaGeo
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
              Indian Judicial Crime & Geospatial Intelligence
            </p>
          </div>
        </div>

        {/* Navigation Pills */}
        <nav className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-800">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </nav>

        {/* Live Backend Status */}
        <div className="hidden xl:flex items-center gap-2.5 text-xs">
          {apiError ? (
            <span className="px-2.5 py-1 rounded-full bg-red-950/70 border border-red-800 text-red-300 font-medium">
              Backend Offline
            </span>
          ) : filtersMeta ? (
            <>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-slate-200">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                <strong>{filtersMeta.total_cases.toLocaleString()}</strong> cases
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                  filtersMeta.ollama_available
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
                title="Tier-3 Ollama LLM Fallback status"
              >
                <Cpu className="w-3.5 h-3.5" />
                Ollama: {filtersMeta.ollama_available ? 'Online' : 'Standby'}
              </span>
            </>
          ) : (
            <span className="text-slate-500">Connecting…</span>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {activeTab === 'map' && <IndiaCrimeMap filtersMeta={filtersMeta} />}
        {activeTab === 'clustering' && <ClusteringLab />}
        {activeTab === 'extractor' && (
          <PdfExtractorStudio
            ollamaAvailable={Boolean(filtersMeta?.ollama_available)}
            onCaseSaved={refreshMetadata}
          />
        )}
        {activeTab === 'insights' && <PolicyInsights filtersMeta={filtersMeta} />}
      </div>
    </div>
  )
}
