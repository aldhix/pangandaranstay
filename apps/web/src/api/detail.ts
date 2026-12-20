import { config } from '../config.ts'
import type { DetailPenginapan, OpsiItem } from '../types/api.ts'
import { ambilOpsiFilter } from './katalog.ts'

export class GalatHttp extends Error {
  status: number
  constructor(status: number) {
    super(`HTTP ${status}`)
    this.status = status
  }
}

/** GET /accommodations/{slug}; 404 (tidak ada / belum terbit) → GalatHttp(404). */
export async function ambilDetail(slug: string, signal?: AbortSignal): Promise<DetailPenginapan> {
  const res = await fetch(`${config.apiBase}/accommodations/${encodeURIComponent(slug)}`, {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new GalatHttp(res.status)
  return ((await res.json()) as { data: DetailPenginapan }).data
}

/** Label jenis hari = day_types dari /catalog/options (satu sumber dengan filter). */
export async function ambilLabelHari(signal?: AbortSignal): Promise<OpsiItem[]> {
  return (await ambilOpsiFilter(signal)).day_types
}
