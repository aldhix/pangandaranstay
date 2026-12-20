// MOCK SEMENTARA F02 (langkah 4a): dihapus di 4c saat src/api/katalog.ts disambung ke API sungguhan.
// Bentuk data mengikuti rencana kontrak; angka hanya untuk tampilan.
import type { FilterKatalog, OpsiFilter, Penginapan, ResponKatalog } from '../types/api.ts'

export const opsiFilterMock: OpsiFilter = {
  facilities: {
    accommodation: [
      { key: 'wifi', label: 'Wi-Fi' },
      { key: 'parking', label: 'Parkir' },
      { key: 'pool', label: 'Kolam renang' },
      { key: 'restaurant', label: 'Restoran' },
      { key: 'beach_access', label: 'Akses pantai' },
    ],
    room: [
      { key: 'ac', label: 'AC' },
      { key: 'tv', label: 'TV' },
      { key: 'private_bathroom', label: 'Kamar mandi pribadi' },
      { key: 'hot_water', label: 'Air panas' },
      { key: 'bed', label: 'Tempat tidur' },
    ],
  },
  price_ranges: [
    { key: 'lt300', label: '< 300rb', min: null, max: 300000 },
    { key: '300_500', label: '300–500rb', min: 300000, max: 500000 },
    { key: '500_1000', label: '500rb–1jt', min: 500000, max: 1000000 },
    { key: 'gt1000', label: '> 1jt', min: 1000000, max: null },
  ],
  day_types: [
    { key: 'weekday', label: 'Weekday' },
    { key: 'weekend', label: 'Weekend' },
    { key: 'holiday', label: 'Libur' },
  ],
}

type Kamar = { guests: number; price: Record<string, number>; facilities: string[] }
type Mock = { item: Omit<Penginapan, 'price_from' | 'day_type'>; facilities: string[]; rooms: Kamar[] }

const tarif = (weekday: number, weekend: number, holiday: number) => ({ weekday, weekend, holiday })

const data: Mock[] = [
  {
    item: { id: 101, slug: 'hotel-surya-pantai', name: 'Hotel Surya Pantai', category: { id: 1, name: 'Hotel' }, location: { id: 1, name: 'Pantai Pangandaran' }, image: 'https://picsum.photos/id/1011/800/600', updated_at: '2026-12-20T08:00:00.000000Z' },
    facilities: ['wifi', 'parking', 'pool', 'restaurant', 'beach_access'],
    rooms: [
      { guests: 2, price: tarif(300000, 350000, 450000), facilities: ['ac', 'tv', 'private_bathroom', 'bed'] },
      { guests: 5, price: tarif(800000, 900000, 1100000), facilities: ['ac', 'tv', 'private_bathroom', 'hot_water', 'bed'] },
    ],
  },
  {
    item: { id: 102, slug: 'villa-karang-hawu', name: 'Villa Karang Hawu', category: { id: 2, name: 'Villa' }, location: { id: 1, name: 'Pantai Pangandaran' }, image: null, updated_at: '2026-12-19T08:00:00.000000Z' },
    facilities: ['wifi', 'parking', 'pool'],
    rooms: [{ guests: 8, price: tarif(950000, 1200000, 1500000), facilities: ['ac', 'tv', 'private_bathroom', 'hot_water', 'bed'] }],
  },
  {
    item: { id: 103, slug: 'homestay-bu-ani', name: 'Homestay Bu Ani', category: { id: 3, name: 'Homestay' }, location: { id: 1, name: 'Pantai Pangandaran' }, image: 'https://picsum.photos/id/1015/800/600', updated_at: '2026-12-18T08:00:00.000000Z' },
    facilities: ['wifi', 'parking'],
    rooms: [
      { guests: 2, price: tarif(150000, 200000, 250000), facilities: ['tv', 'bed'] },
      { guests: 4, price: tarif(250000, 300000, 400000), facilities: ['ac', 'tv', 'private_bathroom', 'bed'] },
    ],
  },
  {
    item: { id: 104, slug: 'pondok-ombak-biru', name: 'Pondok Ombak Biru', category: { id: 3, name: 'Homestay' }, location: { id: 1, name: 'Pantai Pangandaran' }, image: 'https://picsum.photos/id/1016/800/600', updated_at: '2026-12-17T08:00:00.000000Z' },
    facilities: ['wifi', 'beach_access'],
    rooms: [{ guests: 3, price: tarif(350000, 450000, 550000), facilities: ['ac', 'private_bathroom', 'hot_water', 'bed'] }],
  },
  {
    item: { id: 105, slug: 'resort-citumang', name: 'Resort Citumang', category: { id: 1, name: 'Hotel' }, location: { id: 1, name: 'Pantai Pangandaran' }, image: 'https://picsum.photos/id/1018/800/600', updated_at: '2026-12-16T08:00:00.000000Z' },
    facilities: ['wifi', 'parking', 'pool', 'restaurant'],
    rooms: [
      { guests: 2, price: tarif(550000, 650000, 800000), facilities: ['ac', 'tv', 'private_bathroom', 'hot_water', 'bed'] },
      { guests: 6, price: tarif(1100000, 1300000, 1600000), facilities: ['ac', 'tv', 'private_bathroom', 'hot_water', 'bed'] },
    ],
  },
]

const adaDi = (sub: string[], semua: string[]) => sub.every((k) => semua.includes(k))

/** Logika filter tiruan: harga + tamu + fasilitas kamar harus cocok di tipe kamar yang sama. */
export function saringMock(filter: FilterKatalog): Penginapan[] {
  const rentang = opsiFilterMock.price_ranges.find((r) => r.key === filter.harga)
  const hari = opsiFilterMock.day_types.find((d) => d.key === filter.hari) ?? null
  const q = filter.q.trim().toLowerCase()
  const fasPenginapan = filter.fasilitas.filter((k) => opsiFilterMock.facilities.accommodation.some((o) => o.key === k))
  const fasKamar = filter.fasilitas.filter((k) => opsiFilterMock.facilities.room.some((o) => o.key === k))
  const tamu = Number(filter.tamu) || 0

  const hasil: Penginapan[] = []
  for (const m of data) {
    if (q && !m.item.name.toLowerCase().includes(q)) continue
    if (filter.kategori && String(m.item.category.id) !== filter.kategori) continue
    if (filter.kawasan && String(m.item.location.id) !== filter.kawasan) continue
    if (!adaDi(fasPenginapan, m.facilities)) continue
    const harga: number[] = []
    for (const k of m.rooms) {
      const p = hari ? k.price[hari.key] : Math.min(...Object.values(k.price))
      if (tamu && k.guests < tamu) continue
      if (!adaDi(fasKamar, k.facilities)) continue
      if (rentang && ((rentang.min !== null && p < rentang.min) || (rentang.max !== null && p >= rentang.max))) continue
      harga.push(p)
    }
    if (harga.length === 0) continue
    hasil.push({ ...m.item, price_from: Math.min(...harga), day_type: hari })
  }
  if (filter.urut === 'harga_asc') hasil.sort((a, b) => a.price_from - b.price_from)
  else if (filter.urut === 'harga_desc') hasil.sort((a, b) => b.price_from - a.price_from)
  else hasil.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  return hasil
}

export function responMock(filter: FilterKatalog, page: number, perPage: number): ResponKatalog {
  const semua = saringMock(filter)
  const last = Math.max(1, Math.ceil(semua.length / perPage))
  return {
    data: semua.slice((page - 1) * perPage, page * perPage),
    meta: { current_page: page, last_page: last, per_page: perPage, total: semua.length },
  }
}
