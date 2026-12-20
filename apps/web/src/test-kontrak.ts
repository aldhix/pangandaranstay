// Data uji = salinan contoh JSON di Kontrak API (docs/plans/2026-12-20-F01-katalog.md).
import type { Penginapan, PilihanKatalog, ResponKatalog } from './types/api.ts'

export const pilihanKontrak: PilihanKatalog = {
  categories: [
    { id: 1, name: 'Hotel' },
    { id: 2, name: 'Villa' },
  ],
  locations: [{ id: 1, name: 'Pantai Pangandaran' }],
}

export const hotelSurya: Penginapan = {
  id: 1,
  slug: 'hotel-surya-pantai',
  name: 'Hotel Surya Pantai',
  category: { id: 1, name: 'Hotel' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  image: 'https://picsum.photos/id/1011/800/600',
  price_from: 450000,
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
  updated_at: '2026-12-19T08:00:00.000000Z',
}

export function respon(data: Penginapan[], page = 1, lastPage = 1, total = data.length): ResponKatalog {
  return { data, meta: { current_page: page, last_page: lastPage, per_page: 12, total } }
}
