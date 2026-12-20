// Data tiruan 4a (sementara; dihapus di 4c saat tersambung API).
import type { DetailPenginapan, OpsiItem } from '../types/api.ts'

export const labelHariTiruan: OpsiItem[] = [
  { key: 'weekday', label: 'Weekday' },
  { key: 'weekend', label: 'Weekend' },
  { key: 'holiday', label: 'Libur' },
]

const wifi = { key: 'wifi', label: 'Wi-Fi' }
const parkir = { key: 'parking', label: 'Parkir' }
const ac = { key: 'ac', label: 'AC' }
const tv = { key: 'tv', label: 'TV' }

export const detailTiruan: Record<string, DetailPenginapan> = {
  'hotel-surya-pantai': {
    id: 1,
    slug: 'hotel-surya-pantai',
    name: 'Hotel Surya Pantai',
    description:
      'Hotel bintang tiga hanya lima menit jalan kaki dari Pantai Pangandaran. Kamar bersih, sarapan termasuk, dan kolam renang di lantai dasar.',
    address: 'Jl. Kidang Pananjung No. 12, Pangandaran',
    maps_url: 'https://maps.google.com/?q=Hotel+Surya+Pantai+Pangandaran',
    whatsapp_number: '+6281234567890',
    category: { id: 1, name: 'Hotel' },
    location: { id: 1, name: 'Pantai Pangandaran' },
    facilities: [wifi, parkir, { key: 'pool', label: 'Kolam renang' }],
    images: [
      'https://picsum.photos/id/1011/1200/800',
      'https://picsum.photos/id/1015/1200/800',
      'https://picsum.photos/id/1016/1200/800',
      'https://picsum.photos/id/1018/1200/800',
      'https://picsum.photos/id/1019/1200/800',
    ],
    room_types: [
      {
        id: 1,
        name: 'Standar',
        capacity: 2,
        facilities: [ac, tv],
        images: ['https://picsum.photos/id/1025/600/400'],
        prices: { weekday: 450000, weekend: 550000, holiday: 700000 },
      },
      {
        id: 2,
        name: 'Deluxe',
        capacity: 3,
        facilities: [ac, tv, wifi],
        images: ['https://picsum.photos/id/1035/600/400'],
        prices: { weekday: 600000, weekend: 750000, holiday: 950000 },
      },
      {
        id: 3,
        name: 'Family',
        capacity: 5,
        facilities: [ac, tv],
        images: ['https://picsum.photos/id/1036/600/400'],
        prices: { weekday: 850000, weekend: 1000000, holiday: 1300000 },
      },
    ],
    price_from: 450000,
    updated_at: '2026-12-20T08:00:00.000000Z',
  },
  'villa-karang-hawu': {
    id: 2,
    slug: 'villa-karang-hawu',
    name: 'Villa Karang Hawu',
    description: 'Villa pribadi dengan dua kamar tidur dan dapur, cocok untuk keluarga besar. Lima menit berkendara ke pantai.',
    address: 'Jl. Karang Hawu No. 7, Pangandaran',
    maps_url: 'https://maps.google.com/?q=Villa+Karang+Hawu+Pangandaran',
    whatsapp_number: '+6282198765432',
    category: { id: 2, name: 'Villa' },
    location: { id: 1, name: 'Pantai Pangandaran' },
    facilities: [wifi, parkir],
    images: ['https://picsum.photos/id/1040/1200/800', 'https://picsum.photos/id/1043/1200/800'],
    room_types: [
      {
        id: 4,
        name: 'Villa 2 kamar',
        capacity: 8,
        facilities: [ac, tv],
        images: [],
        prices: { weekday: 950000, weekend: 1200000, holiday: 1600000 },
      },
    ],
    price_from: 950000,
    updated_at: '2026-12-19T08:00:00.000000Z',
  },
}
