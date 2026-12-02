import axios, { type AxiosInstance } from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'
const IS_PRODUCTION = import.meta.env.PROD && !API_BASE.includes('localhost')

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

export interface Author {
  first?: string
  last?: string
  middle?: string
  full?: string
}

export interface Reference {
  id: number
  ref_type: string
  citation_key?: string
  title: string
  authors?: Author[]
  editors?: Author[]
  year?: number
  month?: string
  day?: number
  journal?: string
  volume?: string
  issue?: string
  pages?: string
  publisher?: string
  place?: string
  booktitle?: string
  institution?: string
  school?: string
  organization?: string
  doi?: string
  isbn?: string
  issn?: string
  url?: string
  abstract?: string
  keywords?: string
  notes?: string
  language: string
  group_id?: number
  created_at: string
  updated_at?: string
  is_duplicate: boolean
  files: ReferenceFile[]
}

export interface ReferenceFile {
  id: number
  filename: string
  original_filename: string
  file_size?: number
  mime_type?: string
  uploaded_at: string
}

export interface Group {
  id: number
  name: string
  description?: string
  color: string
  created_at: string
  updated_at?: string
}

export interface CitationStyle {
  id: number
  name: string
  key: string
  description?: string
  is_active: boolean
}

export interface CitationResponse {
  citations: Record<string, string>
  bibliography: string[]
}

export interface ImportPreview {
  total: number
  references: any[]
  duplicates: number[]
  new_count: number
}

// LocalStorage fallback keys
const STORAGE_KEYS = {
  refs: 'refmanager_refs',
  groups: 'refmanager_groups',
  styles: 'refmanager_styles',
}

function getFromStorage<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : fallback
  } catch {
    return fallback
  }
}

function saveToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {}
}

// Mock data for offline demo
const MOCK_REFS: Reference[] = [
  {
    id: 1,
    ref_type: 'article',
    citation_key: 'smith2024',
    title: 'تأثير الذكاء الاصطناعي في التعليم',
    authors: [{ last: 'أحمد', first: 'لؤي' }, { last: 'محمد', first: 'علي' }],
    year: 2024,
    journal: 'المجلة العلمية',
    volume: '12',
    pages: '45-60',
    doi: '10.1234/example',
    language: 'ar',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_duplicate: false,
    files: [],
  },
  {
    id: 2,
    ref_type: 'book',
    citation_key: 'jones2023',
    title: 'مرجع الإدارة الحديثة',
    authors: [{ last: 'جونز', first: 'روبرت' }],
    year: 2023,
    publisher: 'دار النشر العربية',
    place: 'القاهرة',
    isbn: '978-1234567890',
    language: 'ar',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_duplicate: false,
    files: [],
  },
]

const MOCK_GROUPS: Group[] = [
  { id: 1, name: 'الذكاء الاصطناعي', description: 'أبحاث الذكاء الاصطناعي', color: '#3b82f6', created_at: new Date().toISOString() },
  { id: 2, name: 'الإدارة', description: 'كتب الإدارة', color: '#10b981', created_at: new Date().toISOString() },
]

async function withFallback<T>(promise: Promise<{ data: T }>, storageKey: string, mockData: T): Promise<{ data: T }> {
  if (IS_PRODUCTION) {
    return { data: getFromStorage(storageKey, mockData) }
  }
  try {
    const result = await promise
    saveToStorage(storageKey, result.data)
    return result
  } catch {
    return { data: getFromStorage(storageKey, mockData) }
  }
}

export const refsApi = {
  list: (params?: { search?: string; group_id?: number | null; ref_type?: string | null; sort?: string; order?: string }) =>
    withFallback(api.get<Reference[]>('/references/', { params: params as any }), STORAGE_KEYS.refs, MOCK_REFS),
  get: (id: number) =>
    withFallback(api.get<Reference>(`/references/${id}`), STORAGE_KEYS.refs, MOCK_REFS.find(r => r.id === id)!),
  create: (data: any) => {
    const newRef = { ...data, id: Date.now(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), is_duplicate: false, files: [] }
    if (IS_PRODUCTION) {
      const refs = getFromStorage(STORAGE_KEYS.refs, MOCK_REFS)
      refs.unshift(newRef)
      saveToStorage(STORAGE_KEYS.refs, refs)
      return Promise.resolve({ data: newRef })
    }
    return api.post<Reference>('/references/', data)
  },
  update: (id: number, data: any) => {
    if (IS_PRODUCTION) {
      const refs = getFromStorage(STORAGE_KEYS.refs, MOCK_REFS).map(r => r.id === id ? { ...r, ...data, updated_at: new Date().toISOString() } : r)
      saveToStorage(STORAGE_KEYS.refs, refs)
      const updated = refs.find(r => r.id === id)!
      return Promise.resolve({ data: updated })
    }
    return api.patch<Reference>(`/references/${id}`, data)
  },
  delete: (id: number) => {
    if (IS_PRODUCTION) {
      const refs = getFromStorage(STORAGE_KEYS.refs, MOCK_REFS).filter(r => r.id !== id)
      saveToStorage(STORAGE_KEYS.refs, refs)
      return Promise.resolve({ ok: true })
    }
    return api.delete(`/references/${id}`)
  },
  uploadFile: (refId: number, file: File) => {
    const newFile: ReferenceFile = { id: Date.now(), filename: file.name, original_filename: file.name, file_size: file.size, mime_type: file.type, uploaded_at: new Date().toISOString() }
    if (IS_PRODUCTION) {
      return Promise.resolve({ data: newFile })
    }
    const form = new FormData()
    form.append('file', file)
    return api.post<ReferenceFile>(`/references/${refId}/files`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  listFiles: (refId: number) => withFallback(api.get<ReferenceFile[]>(`/references/${refId}/files`), `files_${refId}`, []),
  deleteFile: (fileId: number) => api.delete(`/files/${fileId}`),
}

export const groupsApi = {
  list: () => withFallback(api.get<Group[]>('/groups/'), STORAGE_KEYS.groups, MOCK_GROUPS),
  create: (data: { name: string; description?: string; color?: string }) => {
    const newGroup = { ...data, id: Date.now(), created_at: new Date().toISOString() }
    if (IS_PRODUCTION) {
      const groups = getFromStorage(STORAGE_KEYS.groups, MOCK_GROUPS)
      groups.push(newGroup)
      saveToStorage(STORAGE_KEYS.groups, groups)
      return Promise.resolve({ data: newGroup })
    }
    return api.post<Group>('/groups/', data)
  },
  update: (id: number, data: any) => {
    if (IS_PRODUCTION) {
      const groups = getFromStorage(STORAGE_KEYS.groups, MOCK_GROUPS).map(g => g.id === id ? { ...g, ...data } : g)
      saveToStorage(STORAGE_KEYS.groups, groups)
      return Promise.resolve({ data: groups.find(g => g.id === id)! })
    }
    return api.patch<Group>(`/groups/${id}`, data)
  },
  delete: (id: number) => {
    if (IS_PRODUCTION) {
      const groups = getFromStorage(STORAGE_KEYS.groups, MOCK_GROUPS).filter(g => g.id !== id)
      saveToStorage(STORAGE_KEYS.groups, groups)
      return Promise.resolve({ ok: true })
    }
    return api.delete(`/groups/${id}`)
  },
}

export const citationsApi = {
  generate: (referenceIds: number[], style: string) =>
    withFallback(api.post<CitationResponse>('/citations/generate', { reference_ids: referenceIds, style }), 'citations', { citations: {}, bibliography: [] }),
  inline: (refId: number, style: string) =>
    withFallback(api.get<{ citation: string; style: string }>(`/citation-inline/${refId}`, { params: { style } }), 'inline', { citation: '', style }),
}

export const stylesApi = {
  list: () => withFallback(api.get<CitationStyle[]>('/styles/'), STORAGE_KEYS.styles, [
    { id: 1, name: 'APA 7th Edition', key: 'apa', description: 'American Psychological Association 7th edition', is_active: true },
    { id: 2, name: 'MLA 9th Edition', key: 'mla', description: 'Modern Language Association 9th edition', is_active: true },
    { id: 3, name: 'Chicago 17th Edition', key: 'chicago', description: 'The Chicago Manual of Style 17th edition', is_active: true },
    { id: 4, name: 'IEEE', key: 'ieee', description: 'Institute of Electrical and Electronics Engineers', is_active: true },
    { id: 5, name: 'Vancouver', key: 'vancouver', description: 'ICMJE / Vancouver style', is_active: true },
    { id: 6, name: 'Harvard', key: 'harvard', description: 'Harvard referencing style', is_active: true },
  ]),
}

export const importExportApi = {
  preview: (format: string, file: File) => api.post<ImportPreview>('/import/preview', new FormData(), { headers: { 'Content-Type': 'multipart/form-data' } }),
  confirm: (records: any[]) => api.post('/import/confirm', { records_json: JSON.stringify(records) }),
  exportRIS: () => api.get<{ content: string; filename: string }>('/export/ris'),
  exportBibTeX: () => api.get<{ content: string; filename: string }>('/export/bibtex'),
}