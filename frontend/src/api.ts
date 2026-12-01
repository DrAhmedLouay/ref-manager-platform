import axios, { type AxiosInstance } from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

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

export const refsApi = {
  list: (params?: { search?: string; group_id?: number | null; ref_type?: string | null; sort?: string; order?: string }) =>
    api.get<Reference[]>('/references/', { params: params as any }),
  get: (id: number) => api.get<Reference>(`/references/${id}`),
  create: (data: any) => api.post<Reference>('/references/', data),
  update: (id: number, data: any) => api.patch<Reference>(`/references/${id}`, data),
  delete: (id: number) => api.delete(`/references/${id}`),
  uploadFile: (refId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<ReferenceFile>(`/references/${refId}/files`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  listFiles: (refId: number) => api.get<ReferenceFile[]>(`/references/${refId}/files`),
  deleteFile: (fileId: number) => api.delete(`/files/${fileId}`),
}

export const groupsApi = {
  list: () => api.get<Group[]>('/groups/'),
  create: (data: { name: string; description?: string; color?: string }) =>
    api.post<Group>('/groups/', data),
  update: (id: number, data: any) => api.patch<Group>(`/groups/${id}`, data),
  delete: (id: number) => api.delete(`/groups/${id}`),
}

export const citationsApi = {
  generate: (referenceIds: number[], style: string) =>
    api.post<CitationResponse>('/citations/generate', { reference_ids: referenceIds, style }),
  inline: (refId: number, style: string) =>
    api.get<{ citation: string; style: string }>(`/citation-inline/${refId}`, { params: { style } }),
}

export const stylesApi = {
  list: () => api.get<CitationStyle[]>('/styles/'),
}

export const importExportApi = {
  preview: (format: string, file: File) => {
    const form = new FormData()
    form.append('format', format)
    form.append('file', file)
    return api.post<ImportPreview>('/import/preview', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  confirm: (records: any[]) => api.post('/import/confirm', { records_json: JSON.stringify(records) }),
  exportRIS: () => api.get<{ content: string; filename: string }>('/export/ris'),
  exportBibTeX: () => api.get<{ content: string; filename: string }>('/export/bibtex'),
}
