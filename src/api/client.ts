export interface HealthResponse {
  status: string
  app: string
  version: string
  total_cases: number
  ollama_available?: boolean
}

export interface CrimeCategoryMeta {
  slug: string
  label: string
  color: string
  count: number
}

export interface FiltersMetadata {
  total_cases: number
  geocoded_cases: number
  court_levels: { name: string; count: number }[]
  top_courts: { name: string; count: number }[]
  states: { name: string; count: number }[]
  crime_categories: CrimeCategoryMeta[]
  year_range: { min: number; max: number }
  ollama_available: boolean
  spacy_available: boolean
}

export interface MapCasePoint {
  id: number
  case_title: string
  court_level: string
  court_name: string | null
  judgment_year: number | null
  judgment_date: string | null
  state: string | null
  district: string | null
  city: string | null
  latitude: number
  longitude: number
  geo_precision: string
  primary_crime_label: string
  primary_crime_display: string
  color: string
  crime_labels: string[]
  ipc_sections: string[]
}

export interface MapCasesResponse {
  total_matching: number
  returned: number
  points: MapCasePoint[]
}

export interface SemanticClusterBubble {
  key: string
  level: 'state' | 'district'
  label: string
  state: string
  district: string | null
  latitude: number
  longitude: number
  count: number
  dominant_crime: string
  dominant_crime_display: string
  color: string
}

export interface SemanticClustersResponse {
  level: 'state' | 'district'
  total_cases: number
  num_clusters: number
  clusters: SemanticClusterBubble[]
}

export interface IpcBnsMapping {
  ipc: string
  bns: string
  offence: string
}

export interface StateChoroplethRow {
  state: string
  total_cases: number
  population_millions?: number | null
  cases_per_10m?: number | null
  dominant_crime: string
  dominant_crime_display: string
  dominant_crime_color: string
  dominant_crime_count: number
  supreme_court_count: number
  high_court_count: number
  top_crimes: { slug: string; label: string; color: string; count: number }[]
}

export interface CaseDetail {
  id: number
  file_name: string
  source_corpus: string
  court_level: string
  court_name: string | null
  case_title: string | null
  petitioner: string | null
  respondent: string | null
  judgment_date: string | null
  judgment_year: number | null
  state: string | null
  district: string | null
  city: string | null
  location_raw: string | null
  location_confidence: number
  location_method: string | null
  location_context: string | null
  latitude: number | null
  longitude: number | null
  geo_precision: string
  primary_crime_label: string
  primary_crime_display: string
  color: string
  crime_labels: string[]
  ipc_sections: string[]
  ipc_bns_mappings?: IpcBnsMapping[]
  acts: string[]
  keywords: string[]
  entities: { persons?: string[]; gpes?: string[] }
  extraction_tiers: string[]
  cluster_kmeans?: string | null
  cluster_gmm?: string | null
  cluster_lda?: string | null
  cluster_dbscan?: string | null
  consensus_label?: string | null
  summary: string | null
}

export interface AutoClusterStatus {
  pending_new_cases: number
  threshold: number
  progress_pct: number
  is_clustering_running: boolean
  last_clustered_at: string | null
  admin_key_required: boolean
  recluster_triggered?: boolean
}

export interface BatchUploadItem {
  file_name: string
  status: 'inserted' | 'enriched' | 'duplicate_skipped' | 'rejected_non_legal' | 'failed' | 'preview_only'
  case_id?: number
  match_layer?: string | null
  court_name?: string
  state?: string | null
  district?: string | null
  primary_crime_display?: string
  reason?: string
}

export interface BatchUploadResult {
  batch_id: number | null
  summary: {
    total_uploaded: number
    inserted: number
    enriched: number
    duplicates_skipped: number
    rejected_non_legal: number
    failed: number
  }
  auto_cluster_status: AutoClusterStatus
  items: BatchUploadItem[]
}

export interface ClusteringRunDTO {
  id: number
  corpus_scope: string
  algorithm: string
  num_cases: number
  num_clusters: number
  silhouette_score: number | null
  calinski_harabasz: number | null
  davies_bouldin: number | null
  label_coverage_pct: number | null
  label_distribution: Record<string, number>
  pairwise_metrics: Record<string, { ari: number | null; nmi: number | null }>
  top_terms: Record<string, string[]>
  notes: string | null
  created_at: string
}

export interface RegionalInsightsResponse {
  total_cases: number
  supreme_court_cases: number
  high_court_cases: number
  states_covered: number
  top_states: StateChoroplethRow[]
  top_crimes: CrimeCategoryMeta[]
  top_ipc_sections: {
    section: string
    ipc?: string
    bns?: string | null
    offence?: string | null
    count: number
  }[]
  yearly_trend: { year: number; total: number; supreme_court: number; high_court: number }[]
  policy_recommendations: {
    state: string
    dominant_crime: string
    dominant_crime_display: string
    share_pct: number
    case_count: number
    top_ipc: string[]
    insight: string
  }[]
}

export interface ClusterProjectionPoint {
  id: number
  x: number
  y: number
  cluster_id: number
  cluster_label: string
  primary_crime_label: string
  primary_crime_display: string
  color: string
  court_level: string
  state: string | null
  case_title: string
}

export interface ClusterProjectionResponse {
  corpus_scope: string
  algorithm: string
  embedding_method: string
  num_points: number
  silhouette_score: number | null
  points: ClusterProjectionPoint[]
}

export interface ExtractionResult {
  saved_case_id: number | null
  dedup_action?: 'inserted' | 'enriched' | 'duplicate_skipped' | null
  dedup_match_layer?: string | null
  file_name: string
  court_level: string
  court_name: string
  court_jurisdiction_states: string[]
  case_title: string | null
  petitioner: string | null
  respondent: string | null
  judgment_date: string | null
  judgment_year: number | null
  location: {
    raw: string | null
    state: string | null
    district: string | null
    city: string | null
    latitude: number | null
    longitude: number | null
    geo_precision: string
    confidence: number
    method: string
    context: string | null
  }
  primary_crime_label: string
  primary_crime_display: string
  color: string
  crime_labels: string[]
  ipc_sections: string[]
  ipc_bns_mappings?: IpcBnsMapping[]
  acts: string[]
  keywords: string[]
  entities: { persons: string[]; gpes: string[] }
  extraction_tiers: string[]
  ollama_used: boolean
  summary: string
}

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000'

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, init)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API ${res.status}: ${text || res.statusText}`)
  }
  return res.json() as Promise<T>
}

export const api = {
  health: () => fetchJson<HealthResponse>('/api/health'),
  getFiltersMetadata: () => fetchJson<FiltersMetadata>('/api/analytics/filters'),
  getIndiaGeoJson: () => fetchJson<GeoJSON.FeatureCollection>('/api/map/geojson'),
  getMapCases: (params: Record<string, string | number | string[] | undefined>) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === '' || v === 'all') return
      if (Array.isArray(v)) {
        v.forEach((item) => sp.append(k, item))
      } else {
        sp.set(k, String(v))
      }
    })
    return fetchJson<MapCasesResponse>(`/api/map/cases?${sp.toString()}`)
  },
  getStateChoropleth: (params: Record<string, string | number | string[] | undefined>) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === '' || v === 'all') return
      if (Array.isArray(v)) {
        v.forEach((item) => sp.append(k, item))
      } else {
        sp.set(k, String(v))
      }
    })
    return fetchJson<{ states: StateChoroplethRow[] }>(`/api/map/choropleth?${sp.toString()}`)
  },
  getMapClusters: (params: Record<string, string | number | string[] | undefined>) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === '' || v === 'all') return
      if (Array.isArray(v)) {
        v.forEach((item) => sp.append(k, item))
      } else {
        sp.set(k, String(v))
      }
    })
    return fetchJson<SemanticClustersResponse>(`/api/map/clusters?${sp.toString()}`)
  },
  getCaseDetail: (id: number) => fetchJson<CaseDetail>(`/api/cases/${id}`),
  getRegionalInsights: (courtLevel?: string, state?: string) => {
    const sp = new URLSearchParams()
    if (courtLevel && courtLevel !== 'all') sp.set('court_level', courtLevel)
    if (state && state !== 'all') sp.set('state', state)
    return fetchJson<RegionalInsightsResponse>(`/api/analytics/insights?${sp.toString()}`)
  },
  getClusteringRuns: (corpusScope?: string) => {
    const sp = new URLSearchParams()
    if (corpusScope && corpusScope !== 'all') sp.set('corpus_scope', corpusScope)
    return fetchJson<{ runs: ClusteringRunDTO[] }>(`/api/clustering/runs?${sp.toString()}`)
  },
  getAutoClusterStatus: () => fetchJson<AutoClusterStatus>('/api/clustering/status'),
  getClusteringProjection: (params: { corpus_scope: string; algorithm: string; k: number; max_cases: number }) => {
    const sp = new URLSearchParams({
      corpus_scope: params.corpus_scope,
      algorithm: params.algorithm,
      k: String(params.k),
      max_cases: String(params.max_cases),
    })
    return fetchJson<ClusterProjectionResponse>(`/api/clustering/projection?${sp.toString()}`)
  },
  runClusteringExperiment: (
    payload: {
      corpus_scope: string
      algorithms: string[]
      k: number
      max_cases: number
    },
    adminKey?: string,
  ) =>
    fetchJson<{ runs: ClusteringRunDTO[]; pairwise: Record<string, { ari: number | null; nmi: number | null }> }>(
      '/api/clustering/run',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminKey ? { 'X-Admin-Key': adminKey } : {}),
        },
        body: JSON.stringify(payload),
      },
    ),
  extractText: (payload: { text: string; file_name?: string; use_ollama?: boolean; save_to_db?: boolean }) =>
    fetchJson<ExtractionResult>('/api/extract/text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  extractPdf: async (file: File, useOllama: boolean, saveToDb: boolean) => {
    const form = new FormData()
    form.append('file', file)
    form.append('use_ollama', String(useOllama))
    form.append('save_to_db', String(saveToDb))
    return fetchJson<ExtractionResult>('/api/extract/pdf', {
      method: 'POST',
      body: form,
    })
  },
  extractBatchPdfs: async (files: File[], saveToDb: boolean) => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    form.append('save_to_db', String(saveToDb))
    form.append('validate_legal', 'true')
    return fetchJson<BatchUploadResult>('/api/extract/batch', {
      method: 'POST',
      body: form,
    })
  },
}
