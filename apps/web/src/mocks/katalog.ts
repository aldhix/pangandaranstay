// Data tiruan sementara (4a). Dibuang di 4c saat API sungguhan tersambung.
import type { Penginapan, Pilihan, PilihanKatalog } from '../types/api.ts'

export const kategoriMock: Pilihan[] = [
  { id: 1, name: 'Hotel' },
  { id: 2, name: 'Villa' },
  { id: 3, name: 'Homestay' },
  { id: 4, name: 'Resort' },
  { id: 5, name: 'Guest House' },
]

export const kawasanMock: Pilihan[] = [
  { id: 1, name: 'Pantai Pangandaran' },
  { id: 2, name: 'Batu Karas' },
  { id: 3, name: 'Madasari' },
  { id: 4, name: 'Green Canyon' },
  { id: 5, name: 'Cikembulan' },
]

export const pilihanMock: PilihanKatalog = { categories: kategoriMock, locations: kawasanMock }

// [nama, kategori, kawasan, harga mulai]
const baris: [string, number, number, number][] = [
  ['Hotel Surya Pantai', 1, 1, 450000],
  ['Villa Karang Hawu', 2, 2, 950000],
  ['Homestay Bu Euis', 3, 1, 250000],
  ['Resort Laut Selatan', 4, 3, 1250000],
  ['Guest House Sinar Pagi', 5, 1, 300000],
  ['Hotel Bumi Pananjung', 1, 1, 520000],
  ['Villa Batu Karas Asri', 2, 2, 800000],
  ['Homestay Pak Ujang', 3, 2, 200000],
  ['Resort Green Canyon Lodge', 4, 4, 1100000],
  ['Guest House Cikembulan Indah', 5, 5, 275000],
  ['Hotel Pasir Putih', 1, 1, 380000],
  ['Villa Madasari Sunset', 2, 3, 1400000],
  ['Homestay Teh Rini', 3, 5, 225000],
  ['Resort Ombak Biru', 4, 1, 1600000],
  ['Guest House Cukang Taneuh', 5, 4, 260000],
  ['Hotel Karang Nini', 1, 3, 600000],
  ['Villa Pantai Barat', 2, 1, 1000000],
  ['Homestay Mang Dadang', 3, 3, 210000],
  ['Resort Palatar Beach', 4, 2, 1350000],
  ['Guest House Cipta Wisata', 5, 2, 320000],
  ['Hotel Citumang Inn', 1, 4, 350000],
  ['Villa Ciputra Hills', 2, 5, 870000],
  ['Homestay Ceu Imas', 3, 1, 240000],
  ['Guest House Pondok Selancar', 5, 3, 290000],
]

// Foto pemandangan pilihan (sementara, 4a).
const fotoId = [1011, 1015, 1016, 1018, 1039, 1043, 1044, 1050, 1053, 128, 142, 164, 188, 211, 28, 37, 47, 49, 54, 58, 1036, 135, 177, 190]

const slugKan = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const penginapanMock: Penginapan[] = baris.map(([name, k, l, price_from], i) => {
  const slug = slugKan(name)
  return {
    id: i + 1,
    slug,
    name,
    category: kategoriMock.find((x) => x.id === k)!,
    location: kawasanMock.find((x) => x.id === l)!,
    image: `https://picsum.photos/id/${fotoId[i % fotoId.length]}/800/600`,
    price_from,
    updated_at: new Date(Date.UTC(2026, 11, 20 - i, 8, 0, 0)).toISOString(),
  }
})
