import { config } from '../config.ts'
import type { FilterKatalog, OpsiKatalog, ResponKatalog } from '../types/api.ts'

const PER_HALAMAN = 12

async function ambilJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${config.apiBase}${path}`, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

/** Parameter query sesuai Kontrak API; nilai kosong tidak dikirim. */
function paramKatalog(filter: FilterKatalog, page: number, perPage: number): string {
  const p = new URLSearchParams()
  const q = filter.q.trim()
  if (q) p.set('q', q)
  if (filter.kategori) p.set('category_id', filter.kategori)
  if (filter.kawasan) p.set('location_id', filter.kawasan)
  if (filter.hari) p.set('day_type', filter.hari)
  if (filter.harga) p.set('price_range', filter.harga)
  if (filter.tamu) p.set('guests', filter.tamu)
  if (filter.fasilitas.length > 0) p.set('facilities', filter.fasilitas.join(','))
  if (filter.urut) p.set('sort', filter.urut)
  p.set('page', String(page))
  p.set('per_page', String(perPage))
  return p.toString()
}

export function ambilKatalog(filter: FilterKatalog, page: number, signal?: AbortSignal): Promise<ResponKatalog> {
  return ambilJson<ResponKatalog>(`/accommodations?${paramKatalog(filter, page, PER_HALAMAN)}`, signal)
}

/** Satu request: kategori, kawasan, fasilitas, rentang harga, jenis hari. */
export function ambilOpsiFilter(signal?: AbortSignal): Promise<OpsiKatalog> {
  return ambilJson<OpsiKatalog>('/catalog/options', signal)
}

/** Jumlah hasil untuk draf filter di panel = meta.total dari per_page=1. */
export async function hitungKatalog(filter: FilterKatalog, signal?: AbortSignal): Promise<number> {
  const r = await ambilJson<ResponKatalog>(`/accommodations?${paramKatalog(filter, 1, 1)}`, signal)
  return r.meta.total
}
