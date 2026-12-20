import { config } from '../config.ts'
import { opsiFilterMock, responMock } from '../mocks/filter.ts' // MOCK SEMENTARA F02, dihapus di 4c
import type { FilterKatalog, OpsiFilter, PilihanKatalog, ResponKatalog } from '../types/api.ts'

const PER_HALAMAN = 12

async function ambilJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${config.apiBase}${path}`, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

const adaFilterF02 = (f: FilterKatalog) => f.hari !== '' || f.harga !== '' || f.tamu !== '' || f.fasilitas.length > 0

/** MOCK SEMENTARA F02: balasan tiruan setelah jeda singkat; menghormati pembatalan. Dihapus di 4c. */
function tiru<T>(isi: () => T, signal?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const batal = () => reject(new DOMException('Dibatalkan', 'AbortError'))
    if (signal?.aborted) return batal()
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', batal)
      resolve(isi())
    }, 120)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      batal()
    })
  })
}

export function ambilKatalog(filter: FilterKatalog, page: number, signal?: AbortSignal): Promise<ResponKatalog> {
  // Sementara: filter F02 aktif -> data tiruan; selain itu tetap API F01.
  if (adaFilterF02(filter)) return tiru(() => responMock(filter, page, PER_HALAMAN), signal)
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

/** MOCK SEMENTARA F02: opsi fasilitas, rentang harga, jenis hari (nanti dari /catalog/options). */
export function ambilOpsiFilter(signal?: AbortSignal): Promise<OpsiFilter> {
  return tiru(() => opsiFilterMock, signal)
}

/** MOCK SEMENTARA F02: jumlah hasil untuk draf filter di panel. */
export function hitungKatalog(filter: FilterKatalog, signal?: AbortSignal): Promise<number> {
  return tiru(() => responMock(filter, 1, PER_HALAMAN).meta.total, signal)
}
