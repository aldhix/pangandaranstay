// Data uji = salinan contoh JSON di Kontrak API (docs/plans/*.md: F01, F03, F08).
import type { DetailPenginapan, OpsiKatalog, Penginapan, PenginapanAdminDetail, PenginapanAdminRingkas, Pilihan, ResponDaftarAdmin, ResponKatalog, StatusAdmin } from './types/api.ts'

export const pilihanKontrak: OpsiKatalog = {
  categories: [
    { id: 1, name: 'Hotel' },
    { id: 2, name: 'Villa' },
  ],
  locations: [{ id: 1, name: 'Pantai Pangandaran' }],
  facilities: {
    accommodation: [
      { key: 'wifi', label: 'Wi-Fi' },
      { key: 'parking', label: 'Parkir' },
    ],
    room: [
      { key: 'ac', label: 'AC' },
      { key: 'tv', label: 'TV' },
    ],
  },
  price_ranges: [
    { key: 'lt300', label: '< 300rb', min: null, max: 300000 },
    { key: '300_500', label: '300–500rb', min: 300000, max: 500000 },
    { key: '500_1000', label: '500rb–1jt', min: 500000, max: 1000000 },
    { key: 'gt1000', label: '≥ 1jt', min: 1000000, max: null },
  ],
  day_types: [
    { key: 'weekday', label: 'Weekday' },
    { key: 'weekend', label: 'Weekend' },
    { key: 'holiday', label: 'Libur' },
  ],
}

export const hotelSurya: Penginapan = {
  id: 1,
  slug: 'hotel-surya-pantai',
  name: 'Hotel Surya Pantai',
  category: { id: 1, name: 'Hotel' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  image: 'https://picsum.photos/id/1011/800/600',
  price_from: 450000,
  day_type: null,
  updated_at: '2026-12-20T08:00:00.000000Z',
}

export const villaKarang: Penginapan = {
  id: 2,
  slug: 'villa-karang-hawu',
  name: 'Villa Karang Hawu',
  category: { id: 2, name: 'Villa' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  image: null,
  price_from: 950000,
  day_type: null,
  updated_at: '2026-12-19T08:00:00.000000Z',
}

export function respon(data: Penginapan[], page = 1, lastPage = 1, total = data.length): ResponKatalog {
  return { data, meta: { current_page: page, last_page: lastPage, per_page: 12, total } }
}

// Salinan contoh JSON Kontrak API F03 (docs/plans/2026-12-20-F03-detail-penginapan.md); "…" diisi nilai contoh.
export const detailKontrak: DetailPenginapan = {
  id: 1,
  slug: 'hotel-surya-pantai',
  name: 'Hotel Surya Pantai',
  description: 'Hotel lima menit dari pantai.',
  address: 'Jl. Kidang Pananjung No. 12',
  maps_url: 'https://maps.google.com/?q=Hotel+Surya+Pantai',
  whatsapp_number: '+6281234567890',
  category: { id: 1, name: 'Hotel' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  facilities: [{ key: 'wifi', label: 'Wi-Fi' }],
  images: ['https://example.test/a.jpg'],
  room_types: [
    {
      id: 1,
      name: 'Standar',
      capacity: 2,
      facilities: [{ key: 'ac', label: 'AC' }],
      images: [],
      prices: { weekday: 450000, weekend: 550000, holiday: 700000 },
    },
  ],
  price_from: 450000,
  updated_at: '2026-12-20T10:00:00+07:00',
}

export const galatDetailKontrak = { message: 'Penginapan tidak ditemukan.' }

// Salinan contoh JSON Kontrak API F08 (docs/plans/2026-12-21-F08-tinjau-pengajuan.md); "…" diisi nilai contoh.
const item = (id: number, name: string, status: StatusAdmin, status_label: string, cat: Pilihan, loc: Pilihan, submitted_at: string, published_at: string | null = null): PenginapanAdminRingkas => ({
  id,
  name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  status,
  status_label,
  category: cat,
  location: loc,
  submitted_at,
  published_at,
})

export const pondokBambu = item(31, 'Homestay Pondok Bambu', 'pending', 'Menunggu tinjauan', { id: 3, name: 'Homestay' }, { id: 2, name: 'Batu Karas' }, '2026-12-21T02:15:00Z')
export const karangHijau = item(30, 'Villa Karang Hijau', 'pending', 'Menunggu tinjauan', { id: 2, name: 'Villa' }, { id: 1, name: 'Pantai Pangandaran' }, '2026-12-20T09:40:00Z')
export const pasirPutih = item(26, 'Hotel Pasir Putih', 'published', 'Terbit', { id: 1, name: 'Hotel' }, { id: 1, name: 'Pantai Pangandaran' }, '2026-11-02T08:00:00Z', '2026-12-01T03:00:00Z')

export const daftarPendingKontrak: ResponDaftarAdmin = { data: [pondokBambu, karangHijau], meta: { current_page: 1, last_page: 1, per_page: 15, total: 2 } }
export const daftarSemuaKontrak: ResponDaftarAdmin = { data: [pondokBambu, karangHijau, pasirPutih], meta: { current_page: 1, last_page: 2, per_page: 15, total: 18 } }
export const daftarKosongKontrak: ResponDaftarAdmin = { data: [], meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 } }
export const galatStatusKontrak = { message: 'Status tidak dikenal.', errors: { status: ['Status tidak dikenal.'] } }

const isiDetail = {
  description: 'Homestay dekat pantai, suasana tenang.',
  address: 'Jl. Pantai Barat No. 31, Pangandaran',
  maps_url: 'https://maps.app.goo.gl/x' as string | null,
  contact_name: 'Pak Ujang',
  whatsapp_number: '6281234567890',
  facilities: [{ key: 'wifi', label: 'WiFi' }],
  images: ['https://example.test/foto-1.jpg'],
  photos: [{ key: 'k1', url: 'https://example.test/foto-1.jpg' }],
  room_types: [
    {
      id: 7,
      name: 'Kamar Deluxe',
      capacity: 2,
      facilities: [{ key: 'ac', label: 'AC' }],
      images: ['https://example.test/kamar-1.jpg'],
      photos: [{ key: 'k9', url: 'https://example.test/kamar-1.jpg' }],
      prices: { weekday: 350000, weekend: 450000, holiday: 550000 },
    },
  ],
  rejection_reason: null as string | null,
  missing: [] as string[],
}

export const detailPendingKontrak: PenginapanAdminDetail = { ...pondokBambu, ...isiDetail }
export const detailTidakLengkapKontrak: PenginapanAdminDetail = { ...karangHijau, ...isiDetail, maps_url: null, missing: ['Tautan Google Maps'] }
export const detailTerbitKontrak: PenginapanAdminDetail = { ...pasirPutih, ...isiDetail }
export const detailTerbitBaruKontrak: PenginapanAdminDetail = { ...detailPendingKontrak, status: 'published', status_label: 'Terbit', published_at: '2026-12-21T03:00:00Z' }
export const detailDitolakKontrak: PenginapanAdminDetail = { ...detailPendingKontrak, status: 'rejected', status_label: 'Ditolak', rejection_reason: 'Foto buram' }
export const detailDraftKontrak: PenginapanAdminDetail = { ...detailTerbitKontrak, status: 'draft', status_label: 'Draft', published_at: null }

export const galatTidakDitemukanKontrak = { message: 'Penginapan tidak ditemukan.' }
export const galatKonflikKontrak = { message: 'Status penginapan sudah berubah. Muat ulang halaman.' }
export const galatPublishKontrak = { message: 'Belum lengkap: Tautan Google Maps', errors: { missing: ['Tautan Google Maps'] } }
export const galatAlasanKontrak = { message: 'Alasan maksimal 500 karakter.', errors: { reason: ['Alasan maksimal 500 karakter.'] } }
export const galatFotoKontrak = { message: 'Foto gagal dipindahkan, coba lagi.' }
