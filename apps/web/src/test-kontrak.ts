// Data uji = salinan contoh JSON di Kontrak API (docs/plans/2026-12-20-F01-katalog.md).
import type { OpsiKatalog, Penginapan, ResponKatalog } from './types/api.ts'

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
