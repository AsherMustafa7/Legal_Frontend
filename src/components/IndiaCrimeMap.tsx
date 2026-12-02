import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  CircleMarker,
  Marker,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import L, { type Layer, type PathOptions } from 'leaflet'
import {
  Filter,
  RotateCcw,
  Search,
  Layers,
  MapPin,
  Loader2,
  Building2,
  AlertTriangle,
  ZoomIn,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  api,
  type FiltersMetadata,
  type MapCasePoint,
  type SemanticClusterBubble,
  type StateChoroplethRow,
} from '../api/client'
import CaseDetailDrawer from './CaseDetailDrawer'

interface IndiaCrimeMapProps {
  filtersMeta: FiltersMetadata | null
}

type LayerMode = 'smart' | 'both' | 'choropleth' | 'pins' | 'heatmap'
type BasemapMode = 'dark' | 'osm' | 'minimal'
type MetricMode = 'raw' | 'per_capita'

interface ViewportBounds {
  min_lat: number
  max_lat: number
  min_lon: number
  max_lon: number
}

function makeClusterBubbleIcon(count: number, color: string) {
  const size = Math.min(54, Math.max(26, Math.round(22 + Math.log10(count + 1) * 10)))
  const display = count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count)
  return L.divIcon({
    className: 'nyayageo-cluster-icon',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      color:#ffffff;
      font-weight:700;
      font-size:${size > 40 ? 12 : 11}px;
      display:flex;
      align-items:center;
      justify-content:center;
      border:2px solid rgba(255,255,255,0.88);
      box-shadow:0 6px 18px rgba(0,0,0,0.45);
      opacity:0.92;
    ">${display}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function MapViewportController({
  selectedState,
  flyTarget,
  onViewportChange,
}: {
  selectedState: string
  flyTarget: { lat: number; lon: number; zoom: number } | null
  onViewportChange: (zoom: number, bounds: ViewportBounds) => void
}) {
  const map = useMap()

  const emit = useCallback(() => {
    const b = map.getBounds()
    onViewportChange(map.getZoom(), {
      min_lat: Number(b.getSouth().toFixed(4)),
      max_lat: Number(b.getNorth().toFixed(4)),
      min_lon: Number(b.getWest().toFixed(4)),
      max_lon: Number(b.getEast().toFixed(4)),
    })
  }, [map, onViewportChange])

  useMapEvents({
    zoomend: emit,
    moveend: emit,
  })

  useEffect(() => {
    emit()
    const timer = window.setTimeout(() => {
      map.invalidateSize()
      emit()
    }, 150)
    const onResize = () => {
      map.invalidateSize()
      emit()
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [emit, map])

  useEffect(() => {
    if (!selectedState || selectedState === 'all') {
      const defaultZoom = window.innerWidth < 640 ? 4 : 5
      map.setView([22.4, 80.5], defaultZoom, { animate: true })
    }
  }, [selectedState, map])

  useEffect(() => {
    if (flyTarget) {
      map.flyTo([flyTarget.lat, flyTarget.lon], flyTarget.zoom, { duration: 0.65 })
    }
  }, [flyTarget, map])

  return null
}

export default function IndiaCrimeMap({ filtersMeta }: IndiaCrimeMapProps) {
  const [geoJson, setGeoJson] = useState<GeoJSON.FeatureCollection | null>(null)
  const [points, setPoints] = useState<MapCasePoint[]>([])
  const [clusters, setClusters] = useState<SemanticClusterBubble[]>([])
  const [totalMatching, setTotalMatching] = useState(0)
  const [choropleth, setChoropleth] = useState<StateChoroplethRow[]>([])
  const [loading, setLoading] = useState(true)

  // Live Zoom & Viewport for Semantic Zoom
  const initialZoom = typeof window !== 'undefined' && window.innerWidth < 640 ? 4 : 5
  const [mapZoom, setMapZoom] = useState<number>(initialZoom)
  const [viewportBounds, setViewportBounds] = useState<ViewportBounds | null>(null)
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lon: number; zoom: number } | null>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  // Filters
  const [courtLevel, setCourtLevel] = useState<string>('all')
  const [courtName, setCourtName] = useState<string>('all')
  const [selectedState, setSelectedState] = useState<string>('all')
  const [selectedCrimes, setSelectedCrimes] = useState<string[]>([])
  const [ipcSection, setIpcSection] = useState<string>('')
  const [yearFrom, setYearFrom] = useState<string>('')
  const [yearTo, setYearTo] = useState<string>('')
  const [search, setSearch] = useState<string>('')
  const [layerMode, setLayerMode] = useState<LayerMode>('smart')
  const [basemap, setBasemap] = useState<BasemapMode>('dark')
  const [metricMode, setMetricMode] = useState<MetricMode>('raw')
  const [showAllCrimes, setShowAllCrimes] = useState(false)

  // Selected Case Drawer
  const [activeCaseId, setActiveCaseId] = useState<number | null>(null)

  const handleViewportChange = useCallback((zoom: number, bounds: ViewportBounds) => {
    setMapZoom(zoom)
    setViewportBounds(bounds)
  }, [])

  const smartTier: 'state' | 'district' | 'pins' =
    mapZoom <= 5 ? 'state' : mapZoom <= 8 ? 'district' : 'pins'

  useEffect(() => {
    api
      .getIndiaGeoJson()
      .then((geo) => setGeoJson(geo))
      .catch(console.error)
  }, [])

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      setLoading(true)
      const baseParams = {
        court_level: courtLevel,
        court_name: courtName,
        state: selectedState,
        crime_label: selectedCrimes,
        ipc_section: ipcSection.trim() || undefined,
        year_from: yearFrom ? Number(yearFrom) : undefined,
        year_to: yearTo ? Number(yearTo) : undefined,
        search: search.trim() || undefined,
      }

      if (layerMode === 'smart' && smartTier !== 'pins') {
        const clusterParams = {
          ...baseParams,
          level: smartTier,
          ...(smartTier === 'district' && viewportBounds ? viewportBounds : {}),
        }
        Promise.all([api.getMapClusters(clusterParams), api.getStateChoropleth(baseParams)])
          .then(([clRes, choroRes]) => {
            if (cancelled) return
            setClusters(clRes.clusters)
            setPoints([])
            setTotalMatching(clRes.total_cases)
            setChoropleth(choroRes.states)
          })
          .catch(console.error)
          .finally(() => {
            if (!cancelled) setLoading(false)
          })
      } else {
        const caseParams = {
          ...baseParams,
          ...(layerMode === 'smart' && viewportBounds ? viewportBounds : {}),
          limit: 2500,
        }
        Promise.all([api.getMapCases(caseParams), api.getStateChoropleth(baseParams)])
          .then(([casesRes, choroRes]) => {
            if (cancelled) return
            setClusters([])
            setPoints(casesRes.points)
            setTotalMatching(casesRes.total_matching)
            setChoropleth(choroRes.states)
          })
          .catch(console.error)
          .finally(() => {
            if (!cancelled) setLoading(false)
          })
      }
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [
    courtLevel,
    courtName,
    selectedState,
    selectedCrimes,
    ipcSection,
    yearFrom,
    yearTo,
    search,
    layerMode,
    smartTier,
    viewportBounds,
  ])

  const choroplethByState = useMemo(() => {
    const m = new Map<string, StateChoroplethRow>()
    for (const row of choropleth) m.set(row.state, row)
    return m
  }, [choropleth])

  const maxStateMetric = useMemo(() => {
    if (metricMode === 'per_capita') {
      return Math.max(1, ...choropleth.map((s) => s.cases_per_10m ?? 0))
    }
    return Math.max(1, ...choropleth.map((s) => s.total_cases))
  }, [choropleth, metricMode])

  // Spatial density clusters for Heatmap mode (groups nearby pins into 0.45-deg cells)
  const heatCells = useMemo(() => {
    if (layerMode !== 'heatmap') return []
    const buckets = new Map<
      string,
      { latSum: number; lonSum: number; count: number; color: string; state: string; topCrime: string }
    >()
    for (const pt of points) {
      const key = `${Math.round(pt.latitude * 2.2)}:${Math.round(pt.longitude * 2.2)}`
      const existing = buckets.get(key)
      if (existing) {
        existing.latSum += pt.latitude
        existing.lonSum += pt.longitude
        existing.count += 1
      } else {
        buckets.set(key, {
          latSum: pt.latitude,
          lonSum: pt.longitude,
          count: 1,
          color: pt.color,
          state: pt.state || '',
          topCrime: pt.primary_crime_display,
        })
      }
    }
    const list = Array.from(buckets.values()).map((b) => ({
      lat: b.latSum / b.count,
      lon: b.lonSum / b.count,
      count: b.count,
      color: b.color,
      state: b.state,
      topCrime: b.topCrime,
    }))
    const maxCnt = Math.max(1, ...list.map((x) => x.count))
    return list.map((x) => ({ ...x, intensity: x.count / maxCnt }))
  }, [points, layerMode])

  const toggleCrime = (slug: string) => {
    setSelectedCrimes((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug],
    )
  }

  const resetFilters = () => {
    setCourtLevel('all')
    setCourtName('all')
    setSelectedState('all')
    setSelectedCrimes([])
    setIpcSection('')
    setYearFrom('')
    setYearTo('')
    setSearch('')
  }

  const crimeList = filtersMeta?.crime_categories || []
  const visibleCrimes = showAllCrimes ? crimeList : crimeList.slice(0, 14)

  const getStateStyle = (feature?: GeoJSON.Feature): PathOptions => {
    const canonState = (feature?.properties as Record<string, string> | undefined)?.canonical_state || ''
    const stat = choroplethByState.get(canonState)
    const isSelected = selectedState === canonState

    if (layerMode === 'pins') {
      return {
        fillColor: '#1e293b',
        fillOpacity: isSelected ? 0.25 : 0.08,
        color: isSelected ? '#38bdf8' : '#475569',
        weight: isSelected ? 2.4 : 1,
      }
    }

    if (!stat || stat.total_cases === 0) {
      return {
        fillColor: '#0f172a',
        fillOpacity: 0.28,
        color: '#334155',
        weight: 0.9,
      }
    }

    const metricVal =
      metricMode === 'per_capita' ? (stat.cases_per_10m ?? 0) : stat.total_cases
    const intensity = Math.min(1, Math.sqrt(metricVal / maxStateMetric))
    // When a single crime is selected, shade with that crime's semantic color (e.g. Red for Murder)
    const activeSingleColor =
      selectedCrimes.length === 1
        ? crimeList.find((c) => c.slug === selectedCrimes[0])?.color || stat.dominant_crime_color
        : stat.dominant_crime_color

    return {
      fillColor: activeSingleColor,
      fillOpacity:
        layerMode === 'choropleth'
          ? 0.18 + intensity * 0.62
          : layerMode === 'heatmap'
            ? 0.06 + intensity * 0.16
            : 0.1 + intensity * 0.34,
      color: isSelected ? '#ffffff' : '#64748b',
      weight: isSelected ? 2.5 : 1.1,
    }
  }

  const onEachState = (feature: GeoJSON.Feature, layer: Layer) => {
    const props = (feature.properties || {}) as Record<string, string>
    const canonState = props.canonical_state || props.ST_NM || 'Unknown'
    const stat = choroplethByState.get(canonState)

    const rateLine =
      stat?.cases_per_10m != null
        ? `<div style="color:#c084fc;font-size:11px;margin-bottom:4px">Per-Capita: <b>${stat.cases_per_10m.toFixed(1)}</b> cases / 10M pop.</div>`
        : ''

    const tooltipHtml = stat
      ? `<div style="min-width:185px">
           <div style="font-weight:700;font-size:13px;margin-bottom:4px;color:#f8fafc">${canonState}</div>
           <div style="color:#cbd5e1;font-size:11px;margin-bottom:2px">
             <b>${stat.total_cases.toLocaleString()}</b> cases (SC: ${stat.supreme_court_count.toLocaleString()} · HC: ${stat.high_court_count.toLocaleString()})
           </div>
           ${rateLine}
           <div style="font-size:11px;display:flex;align-items:center;gap:6px">
             <span style="width:8px;height:8px;border-radius:999px;display:inline-block;background:${stat.dominant_crime_color}"></span>
             <span>Top: <b>${stat.dominant_crime_display}</b> (${stat.dominant_crime_count.toLocaleString()})</span>
           </div>
         </div>`
      : `<div style="font-weight:600">${canonState}</div><div style="color:#94a3b8;font-size:11px">No matching cases</div>`

    layer.bindTooltip(tooltipHtml, { sticky: true, direction: 'top' })
    layer.on({
      click: () => {
        setSelectedState((prev) => (prev === canonState ? 'all' : canonState))
      },
    })
  }

  const activeLegendItems = useMemo(() => {
    const counts = new Map<string, { label: string; color: string; count: number }>()
    for (const p of points) {
      const existing = counts.get(p.primary_crime_label)
      if (existing) existing.count += 1
      else
        counts.set(p.primary_crime_label, {
          label: p.primary_crime_display,
          color: p.color,
          count: 1,
        })
    }
    return Array.from(counts.entries())
      .map(([slug, v]) => ({ slug, ...v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  }, [points])

  const activeFilterCount =
    (courtLevel !== 'all' ? 1 : 0) +
    (courtName !== 'all' ? 1 : 0) +
    (selectedState !== 'all' ? 1 : 0) +
    selectedCrimes.length +
    (ipcSection.trim() ? 1 : 0) +
    (yearFrom.trim() ? 1 : 0) +
    (yearTo.trim() ? 1 : 0) +
    (search.trim() ? 1 : 0)

  return (
    <div className="relative flex flex-col lg:flex-row h-[calc(100dvh-4rem)] min-h-[500px] overflow-hidden">
      {/* Mobile Backdrop for Slide-Over Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          onClick={() => setMobileFiltersOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-[1050] lg:hidden"
        />
      )}

      {/* Left Filter Sidebar (Permanent on Desktop, Slide-Over Drawer on Mobile/Tablet) */}
      <aside
        className={`fixed inset-y-0 left-0 z-[1100] w-[88vw] max-w-sm bg-slate-900/98 backdrop-blur-xl border-r border-slate-800 flex flex-col overflow-hidden shrink-0 transform transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-84 xl:w-92 lg:translate-x-0 lg:bg-slate-900/95 ${
          mobileFiltersOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-100">Geospatial Filters</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2 py-1 rounded-md hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close filters"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Court Hierarchy Switch */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              Court Hierarchy
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {[
                { id: 'all', label: 'All Courts' },
                { id: 'Supreme Court', label: 'Supreme' },
                { id: 'High Court', label: 'High Court' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    setCourtLevel(opt.id)
                    setCourtName('all')
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                    courtLevel === opt.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Crime Categories (Color-Coded Multi-Select) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Crime Category ({selectedCrimes.length || 'All'})
              </label>
              {selectedCrimes.length > 0 && (
                <button
                  onClick={() => setSelectedCrimes([])}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {visibleCrimes.map((c) => {
                const active = selectedCrimes.includes(c.slug)
                return (
                  <button
                    key={c.slug}
                    onClick={() => toggleCrime(c.slug)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                      active
                        ? 'text-white border-white/60 shadow-sm scale-[1.02]'
                        : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                    style={active ? { backgroundColor: c.color } : undefined}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: active ? '#ffffff' : c.color }}
                    />
                    <span className="truncate max-w-[140px]">{c.label}</span>
                    <span className="text-[10px] opacity-75">{c.count.toLocaleString()}</span>
                  </button>
                )
              })}
            </div>
            {crimeList.length > 14 && (
              <button
                onClick={() => setShowAllCrimes((v) => !v)}
                className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 font-medium"
              >
                {showAllCrimes ? 'Show fewer categories' : `+ Show all ${crimeList.length} crime categories`}
              </button>
            )}
          </div>

          {/* State / UT Filter */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
              State / Union Territory
            </label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All India (36 States & UTs)</option>
              {(filtersMeta?.states || []).map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name} ({st.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {/* Specific Court */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
              Specific Court
            </label>
            <select
              value={courtName}
              onChange={(e) => setCourtName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">Any Court</option>
              {(filtersMeta?.top_courts || []).map((ct) => (
                <option key={ct.name} value={ct.name}>
                  {ct.name} ({ct.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {/* IPC Section & Year Range */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
                IPC §
              </label>
              <input
                type="text"
                value={ipcSection}
                onChange={(e) => setIpcSection(e.target.value)}
                placeholder="e.g. 302"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
                Year From
              </label>
              <input
                type="number"
                value={yearFrom}
                onChange={(e) => setYearFrom(e.target.value)}
                placeholder={String(filtersMeta?.year_range.min || 1950)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
                Year To
              </label>
              <input
                type="number"
                value={yearTo}
                onChange={(e) => setYearTo(e.target.value)}
                placeholder={String(filtersMeta?.year_range.max || 2025)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Keyword Search */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
              Keyword / District Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, district, city…"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Layer Mode */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
              <Layers className="w-3.5 h-3.5" /> Map Layer Mode
            </label>
            <div className="grid grid-cols-5 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(
                [
                  { id: 'smart', label: 'Smart' },
                  { id: 'both', label: 'Both' },
                  { id: 'choropleth', label: 'States' },
                  { id: 'pins', label: 'Pins' },
                  { id: 'heatmap', label: 'Heat' },
                ] as { id: LayerMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setLayerMode(m.id)}
                  className={`py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                    layerMode === m.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Choropleth Normalization Metric */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              State Shading Metric
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(
                [
                  { id: 'raw', label: 'Raw Count' },
                  { id: 'per_capita', label: 'Per 10M Pop.' },
                ] as { id: MetricMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMetricMode(m.id)}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-all ${
                    metricMode === m.id
                      ? 'bg-purple-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Basemap Style (100% Free, No API Key) */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              Basemap Style
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(
                [
                  { id: 'dark', label: 'Dark' },
                  { id: 'osm', label: 'OSM' },
                  { id: 'minimal', label: 'Clean' },
                ] as { id: BasemapMode; label: string }[]
              ).map((b) => (
                <button
                  key={b.id}
                  onClick={() => setBasemap(b.id)}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-all ${
                    basemap === b.id
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer State Quick Summary */}
        {selectedState !== 'all' && choroplethByState.get(selectedState) && (
          <div className="p-3.5 bg-indigo-950/50 border-t border-indigo-800/60 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-indigo-200">{selectedState}</span>
              <button
                onClick={() => setSelectedState('all')}
                className="text-[11px] text-indigo-300 underline"
              >
                All India
              </button>
            </div>
            <div className="text-slate-300">
              {choroplethByState.get(selectedState)!.total_cases.toLocaleString()} cases · Top crime:{' '}
              <strong className="text-white">
                {choroplethByState.get(selectedState)!.dominant_crime_display}
              </strong>
            </div>
          </div>
        )}
      </aside>

      {/* Main Interactive India Map Canvas */}
      <main className="flex-1 min-h-0 w-full h-full relative bg-slate-950">
        {/* Top Floating Status Bar */}
        <div className="absolute top-3 left-3 right-3 z-[800] pointer-events-none flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-3 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl px-2.5 sm:px-4 py-1.5 sm:py-2 shadow-xl">
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
              <span className="text-[11px] sm:text-xs text-slate-300">
                <span className="hidden sm:inline">Matching: </span>
                <strong className="text-white font-bold">{totalMatching.toLocaleString()}</strong>{' '}
                cases
              </span>
            </div>
            <span className="hidden sm:inline text-slate-700">|</span>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300">
              <Building2 className="w-3.5 h-3.5 text-indigo-400" />
              {layerMode === 'smart' && smartTier !== 'pins' ? (
                <span>
                  Clusters: <strong className="text-white">{clusters.length}</strong>
                </span>
              ) : (
                <span>
                  Plotted: <strong className="text-white">{points.length.toLocaleString()}</strong>
                </span>
              )}
            </div>
            {layerMode === 'smart' && (
              <>
                <span className="hidden md:inline text-slate-700">|</span>
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                  <ZoomIn className="w-3.5 h-3.5" />
                  {smartTier === 'state'
                    ? `State Bubbles (z${mapZoom})`
                    : smartTier === 'district'
                      ? `District Bubbles (z${mapZoom})`
                      : `Viewport Pins (z${mapZoom})`}
                </span>
              </>
            )}
            {loading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-indigo-300 ml-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden sm:inline">Updating…</span>
              </span>
            )}
          </div>

          {selectedCrimes.length > 0 && (
            <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-slate-200 shadow-xl">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>
                Active filter:{' '}
                <strong>
                  {selectedCrimes
                    .map((s) => crimeList.find((c) => c.slug === s)?.label || s)
                    .join(', ')}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Leaflet Map */}
        <MapContainer
          center={[22.4, 80.5]}
          zoom={initialZoom}
          minZoom={4}
          maxZoom={13}
          preferCanvas={true}
          zoomControl={false}
          className="w-full h-full"
        >
          {basemap === 'dark' && (
            <>
              <TileLayer
                attribution="&copy; Esri, HERE, Garmin, OpenStreetMap contributors"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              />
              <TileLayer
                attribution=""
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
                opacity={0.75}
              />
            </>
          )}
          {basemap === 'osm' && (
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}
          <MapViewportController
            selectedState={selectedState}
            flyTarget={flyTarget}
            onViewportChange={handleViewportChange}
          />

          {geoJson && (
            <GeoJSON
              key={`${layerMode}-${metricMode}-${selectedState}-${selectedCrimes.join(',')}-${choropleth.length}-${totalMatching}`}
              data={geoJson}
              style={getStateStyle}
              onEachFeature={onEachState}
            />
          )}

          {layerMode === 'smart' &&
            smartTier !== 'pins' &&
            clusters.map((cl) => (
              <Marker
                key={cl.key}
                position={[cl.latitude, cl.longitude]}
                icon={makeClusterBubbleIcon(cl.count, cl.color)}
                eventHandlers={{
                  click: () =>
                    setFlyTarget({
                      lat: cl.latitude,
                      lon: cl.longitude,
                      zoom: cl.level === 'state' ? 7 : 10,
                    }),
                }}
              >
                <Tooltip direction="top" offset={[0, -14]}>
                  <div className="space-y-0.5 text-xs">
                    <div className="font-bold text-white">{cl.label}</div>
                    <div className="text-slate-200">
                      <strong>{cl.count.toLocaleString()}</strong> cases (zero sampling)
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: cl.color }}
                      />
                      <span className="text-slate-300">Top: {cl.dominant_crime_display}</span>
                    </div>
                    <div className="text-[10px] text-emerald-300 pt-0.5">
                      {cl.level === 'state'
                        ? 'Click bubble to zoom into districts →'
                        : 'Click bubble to zoom into case pins →'}
                    </div>
                  </div>
                </Tooltip>
              </Marker>
            ))}

          {layerMode === 'heatmap' &&
            heatCells.map((cell, idx) => {
              const r = 10 + Math.sqrt(cell.intensity) * 28
              const heatColor =
                cell.intensity > 0.6
                  ? '#ef4444'
                  : cell.intensity > 0.3
                    ? '#f97316'
                    : '#eab308'
              return (
                <CircleMarker
                  key={`heat-${idx}`}
                  center={[cell.lat, cell.lon]}
                  radius={r}
                  pathOptions={{
                    stroke: false,
                    fillColor: selectedCrimes.length === 1 ? cell.color : heatColor,
                    fillOpacity: 0.25 + cell.intensity * 0.48,
                  }}
                >
                  <Tooltip direction="top">
                    <div className="text-xs">
                      <div className="font-bold text-white">{cell.state || 'Hotspot Cluster'}</div>
                      <div className="text-slate-300">
                        <strong>{cell.count.toLocaleString()}</strong> plotted cases in cell
                      </div>
                      <div className="text-[11px] text-amber-300">Sample crime: {cell.topCrime}</div>
                    </div>
                  </Tooltip>
                </CircleMarker>
              )
            })}

          {(layerMode === 'both' || layerMode === 'pins' || (layerMode === 'smart' && smartTier === 'pins')) &&
            points.map((pt) => (
              <CircleMarker
                key={pt.id}
                center={[pt.latitude, pt.longitude]}
                radius={selectedCrimes.length === 1 ? 5.5 : 4.5}
                pathOptions={{
                  color: '#020617',
                  weight: 0.8,
                  fillColor: pt.color,
                  fillOpacity: 0.88,
                }}
                eventHandlers={{
                  click: () => setActiveCaseId(pt.id),
                }}
              >
                <Tooltip direction="top" offset={[0, -4]}>
                  <div className="max-w-xs space-y-0.5">
                    <div className="font-bold text-slate-100 leading-snug">{pt.case_title}</div>
                    <div className="text-[11px] text-slate-300">
                      {[pt.city, pt.district, pt.state].filter(Boolean).join(', ')}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] pt-0.5">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: pt.color }}
                      />
                      <span className="font-semibold text-white">{pt.primary_crime_display}</span>
                      <span className="text-slate-400">· {pt.court_level}</span>
                    </div>
                    {pt.ipc_sections.length > 0 && (
                      <div className="text-[10px] font-mono text-amber-300">
                        IPC: {pt.ipc_sections.slice(0, 5).join(', ')}
                      </div>
                    )}
                    <div className="text-[10px] text-indigo-300 pt-0.5">Click pin for full case →</div>
                  </div>
                </Tooltip>
              </CircleMarker>
            ))}
        </MapContainer>

        {/* Bottom-Right Interactive Color Legend */}
        {activeLegendItems.length > 0 && (
          <div className="absolute bottom-4 right-4 z-[800] bg-slate-900/92 backdrop-blur-md border border-slate-700/80 rounded-xl p-3.5 shadow-2xl max-w-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Crime Color Legend (Visible Pins)
            </div>
            <div className="space-y-1.5">
              {activeLegendItems.map((item) => (
                <button
                  key={item.slug}
                  onClick={() => toggleCrime(item.slug)}
                  className="w-full flex items-center justify-between gap-3 text-xs hover:bg-slate-800/70 px-1.5 py-0.5 rounded transition-colors text-left"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-200 truncate">{item.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {item.count.toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Slide-out Case Detail Drawer */}
      <CaseDetailDrawer caseId={activeCaseId} onClose={() => setActiveCaseId(null)} />
    </div>
  )
}
