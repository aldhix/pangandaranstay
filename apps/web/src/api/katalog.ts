import { config } from '../config.ts'
import type { FilterKatalog, PilihanKatalog, ResponKatalog } from '../types/api.ts'

const PER_HALAMAN = 12

async function ambilJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${config.apiBase}${path}`, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

export function ambilKatalog(filter: FilterKatalog, page: number, signal?: AbortSignal): Promise<ResponKatalog> {
  const p = new URLSearchParams()
  const q = filter.q.trim()
  if (q) p.set('q', q)
  if (filter.kategori) p.set('category_id', filter.kategori)
  if (filter.kawasan) p.set('location_id', filter.kawasan)
  if (filter.urut) p.set('sort', filter.urut)
  p.set('page', String(page))
  p.set('per_page', String(PER_HALAMAN))
  return ambilJson<ResponKatalog>(`/accommodations?${p.toString()}`, signal)
}

export function ambilPilihan(signal?: AbortSignal): Promise<PilihanKatalog> {
  return ambilJson<PilihanKatalog>('/catalog/options', signal)
}
