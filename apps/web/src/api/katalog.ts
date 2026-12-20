// Sementara mengembalikan data tiruan (4a). 4c: ganti isi dengan fetch ke API sesuai kontrak.
import { penginapanMock, pilihanMock } from '../mocks/katalog.ts'
import type { FilterKatalog, PilihanKatalog, ResponKatalog } from '../types/api.ts'

const PER_HALAMAN = 12
const DELAY = 400

function tunda(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const batal = () => {
      clearTimeout(t)
      reject(new DOMException('Dibatalkan', 'AbortError'))
    }
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', batal)
      resolve()
    }, DELAY)
    if (signal?.aborted) batal()
    else signal?.addEventListener('abort', batal, { once: true })
  })
}

const modeMock = () => new URLSearchParams(window.location.search).get('mock')

export async function ambilKatalog(filter: FilterKatalog, page: number, signal?: AbortSignal): Promise<ResponKatalog> {
  await tunda(signal)
  const mode = modeMock()
  if (mode === 'gagal') throw new Error('Gagal memuat')
  let hasil = mode === 'kosong' ? [] : [...penginapanMock]
  const q = filter.q.trim().toLowerCase()
  if (q) hasil = hasil.filter((p) => p.name.toLowerCase().includes(q))
  if (filter.kategori) hasil = hasil.filter((p) => String(p.category.id) === filter.kategori)
  if (filter.kawasan) hasil = hasil.filter((p) => String(p.location.id) === filter.kawasan)
  if (filter.urut === 'harga_asc') hasil.sort((a, b) => a.price_from - b.price_from)
  else if (filter.urut === 'harga_desc') hasil.sort((a, b) => b.price_from - a.price_from)
  else hasil.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const total = hasil.length
  return {
    data: hasil.slice((page - 1) * PER_HALAMAN, page * PER_HALAMAN),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(total / PER_HALAMAN)), per_page: PER_HALAMAN, total },
  }
}

export async function ambilPilihan(signal?: AbortSignal): Promise<PilihanKatalog> {
  await tunda(signal)
  if (modeMock() === 'gagal') throw new Error('Gagal memuat')
  return { categories: [...pilihanMock.categories], locations: [...pilihanMock.locations] }
}
