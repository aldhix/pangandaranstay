// Data uji = salinan contoh JSON di Kontrak API (docs/plans/2026-12-20-F01-katalog.md).
import type { DetailPenginapan, OpsiKatalog, Penginapan, ResponKatalog } from './types/api.ts'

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
