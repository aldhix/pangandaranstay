// Data tiruan F08 (4a), dihapus di 4c saat api/admin.ts memanggil API sungguhan.
import { labelStatus } from '../components/LabelStatus.tsx'
import type { ParamPenginapanAdmin, PenginapanAdminDetail, PenginapanAdminRingkas, ResponDaftarAdmin, StatusAdmin } from '../types/api.ts'

const PER_HALAMAN = 15
const JEDA_MS = 250

const jeda = (ms = JEDA_MS) => new Promise<void>((r) => setTimeout(r, ms))

/** Gambar tiruan tanpa jaringan. */
const gambar = (n: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#9ab"/><text x="320" y="250" font-size="40" text-anchor="middle" fill="#fff">Foto ${n}</text></svg>`)}`

export class GalatMock extends Error {
  status: 404 | 409 | 422
  constructor(status: 404 | 409 | 422, message: string) {
    super(message)
    this.status = status
  }
}

const label = labelStatus
const kategori = [{ id: 1, name: 'Hotel' }, { id: 2, name: 'Villa' }, { id: 3, name: 'Homestay' }]
const kawasan = [{ id: 1, name: 'Pantai Pangandaran' }, { id: 2, name: 'Batu Karas' }, { id: 3, name: 'Green Canyon' }]

const baris: [string, StatusAdmin, number, number, string][] = [
  ['Homestay Pondok Bambu', 'pending', 3, 2, '2026-12-21T02:15:00Z'],
  ['Villa Karang Hijau', 'pending', 2, 1, '2026-12-20T09:40:00Z'],
  ['Hotel Ombak Biru', 'pending', 1, 1, '2026-12-19T13:05:00Z'],
  ['Homestay Cemara Asri', 'pending', 3, 3, '2026-12-18T07:30:00Z'],
  ['Villa Tanjung Senja', 'pending', 2, 2, '2026-12-17T11:20:00Z'],
  ['Hotel Pasir Putih', 'published', 1, 1, '2026-11-02T08:00:00Z'],
  ['Villa Samudra', 'published', 2, 2, '2026-11-05T08:00:00Z'],
  ['Homestay Bu Ratna', 'published', 3, 1, '2026-11-08T08:00:00Z'],
  ['Hotel Mutiara Laut', 'published', 1, 2, '2026-11-12T08:00:00Z'],
  ['Villa Bukit Camar', 'published', 2, 3, '2026-11-15T08:00:00Z'],
  ['Homestay Sinar Pagi', 'published', 3, 2, '2026-11-20T08:00:00Z'],
  ['Hotel Karang Taman', 'draft', 1, 1, '2026-10-10T08:00:00Z'],
  ['Villa Teluk Indah', 'draft', 2, 2, '2026-10-14T08:00:00Z'],
  ['Homestay Pak Dadang', 'draft', 3, 3, '2026-10-18T08:00:00Z'],
  ['Villa Angin Barat', 'rejected', 2, 1, '2026-09-21T08:00:00Z'],
  ['Hotel Tepi Karang', 'rejected', 1, 2, '2026-09-25T08:00:00Z'],
]

function buat(): PenginapanAdminDetail[] {
  return baris.map(([name, status, k, l, submitted_at], i) => {
    const id = 31 - i
    const tidakLengkap = id === 29
    return {
      id,
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-'),
      status,
      status_label: label[status],
      category: kategori[k - 1],
      location: kawasan[l - 1],
      submitted_at,
      published_at: status === 'published' ? '2026-12-01T03:00:00Z' : null,
      description: `${name} dekat pantai, suasana tenang, cocok untuk keluarga.`,
      address: `Jl. Pantai Barat No. ${id}, Pangandaran`,
      maps_url: tidakLengkap ? null : `https://maps.google.com/?q=${id}`,
      contact_name: `Pengelola ${i + 1}`,
      whatsapp_number: `62812345678${String(i).padStart(2, '0')}`,
      facilities: [
        { key: 'wifi', label: 'Wi-Fi' },
        { key: 'parking', label: 'Parkir' },
      ],
      images: [gambar(1), gambar(2), gambar(3)],
      room_types: [
        {
          id: id * 10,
          name: 'Kamar Standar',
          capacity: 2,
          facilities: [{ key: 'ac', label: 'AC' }],
          images: [gambar(4)],
          prices: { weekday: 350000, weekend: 450000, holiday: 600000 },
        },
        {
          id: id * 10 + 1,
          name: 'Kamar Keluarga',
          capacity: 5,
          facilities: [{ key: 'ac', label: 'AC' }, { key: 'tv', label: 'TV' }],
          images: [],
          prices: { weekday: 550000, weekend: 700000, holiday: 900000 },
        },
      ],
      rejection_reason: status === 'rejected' ? 'Foto tidak sesuai dengan lokasi.' : null,
      missing: tidakLengkap ? ['Tautan Google Maps'] : [],
    }
  })
}

let data = buat()

/** Untuk test: kembalikan data ke keadaan awal. */
export const resetMock = () => {
  data = buat()
}
export const opsiMock = { categories: kategori, locations: kawasan }

const ringkas = ({ id, name, slug, status, status_label, category, location, submitted_at, published_at }: PenginapanAdminDetail): PenginapanAdminRingkas => ({
  id, name, slug, status, status_label, category, location, submitted_at, published_at,
})

export async function daftarMock(p: ParamPenginapanAdmin): Promise<ResponDaftarAdmin> {
  await jeda()
  const q = p.search.trim().toLowerCase()
  const hasil = data
    .filter((d) => (p.status === 'all' || d.status === p.status) && (!q || d.name.toLowerCase().includes(q)) && (!p.category || String(d.category.id) === p.category) && (!p.location || String(d.location.id) === p.location))
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
  const last_page = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN))
  const page = Math.min(Math.max(1, p.page), last_page)
  return { data: hasil.slice((page - 1) * PER_HALAMAN, page * PER_HALAMAN).map(ringkas), meta: { current_page: page, last_page, per_page: PER_HALAMAN, total: hasil.length } }
}

function cari(id: number) {
  const d = data.find((x) => x.id === id)
  if (!d) throw new GalatMock(404, 'Penginapan tidak ditemukan.')
  return d
}

export async function detailMock(id: number): Promise<PenginapanAdminDetail> {
  await jeda()
  return structuredClone(cari(id))
}

async function ubah(id: number, dari: StatusAdmin[], ke: StatusAdmin, sunting?: (d: PenginapanAdminDetail) => void) {
  await jeda(400)
  const d = cari(id)
  if (!dari.includes(d.status)) throw new GalatMock(409, 'Status penginapan sudah berubah. Muat ulang halaman.')
  sunting?.(d)
  d.status = ke
  d.status_label = label[ke]
  return structuredClone(d)
}

export async function publikasikanMock(id: number) {
  return ubah(id, ['pending', 'draft'], 'published', (d) => {
    if (d.missing.length > 0) throw new GalatMock(422, `Belum lengkap: ${d.missing.join(', ')}`)
    d.published_at = new Date().toISOString()
  })
}

export async function tolakMock(id: number, alasan: string) {
  return ubah(id, ['pending'], 'rejected', (d) => {
    d.rejection_reason = alasan.trim() || null
  })
}

export async function keDraftMock(id: number) {
  return ubah(id, ['published', 'rejected'], 'draft', (d) => {
    d.published_at = null
  })
}
