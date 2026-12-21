// MOCK SEMENTARA F11 4a: data tiruan form kelola penginapan. Dibuang di 4c (diganti API sungguhan).
import type { DrafPengajuan, PenginapanUbah, StatusAdmin } from '../types/api.ts'

export const MAKS_JEDA_MOCK_MS = 300

type Rekaman = { id: number; status: StatusAdmin; data: DrafPengajuan }

const dasar: DrafPengajuan = {
  namaPj: 'Bu Rina',
  whatsapp: '081234567890',
  nama: 'Hotel Pasir Putih',
  kategori: '1',
  kawasan: '1',
  deskripsi: 'Hotel tepi pantai dengan kamar luas dan sarapan.',
  alamat: 'Jl. Pantai Barat No. 12, Pangandaran',
  mapsUrl: 'https://maps.app.goo.gl/abc123',
  fasilitas: ['wifi', 'parking'],
  kamar: [{ uid: 'k-mock-1', nama: 'Deluxe', kapasitas: '2', weekday: '450000', weekend: '600000', holiday: '750000', fasilitas: ['ac'] }],
  setuju: false,
}

const gudang = new Map<number, Rekaman>([
  [26, { id: 26, status: 'published', data: dasar }], // terbit: kosongkan Maps lalu simpan → 422
  [20, { id: 20, status: 'draft', data: { ...dasar, nama: 'Villa Karang Hijau', kategori: '2', mapsUrl: '', kamar: [{ ...dasar.kamar[0], uid: 'k-mock-2', kapasitas: '', weekday: '', weekend: '', holiday: '' }] } }],
  [31, { id: 31, status: 'pending', data: { ...dasar, nama: 'Homestay Pondok Bambu' } }],
])
let nomorBaru = 100

const jeda = () => new Promise<void>((r) => setTimeout(r, MAKS_JEDA_MOCK_MS))
const salin = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

/** Galat tiruan dari "server" (status HTTP + pesan). */
export class GalatMock extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Ambil dari data tiruan; id lain dimuat lewat `muatAsli` (detail admin sungguhan F08) lalu disimpan di data tiruan. */
export async function mockAmbilUbah(id: number, muatAsli: (id: number) => Promise<Rekaman>): Promise<PenginapanUbah> {
  await jeda()
  const r = gudang.get(id) ?? (await muatAsli(id))
  gudang.set(id, r)
  return salin(r)
}

/** Syarat terbit (tiruan): Maps terisi dan setiap tipe kamar lengkap. */
function yangKurang(d: DrafPengajuan): string[] {
  const kurang: string[] = []
  if (d.mapsUrl.trim() === '') kurang.push('Tautan Google Maps')
  if (d.kamar.some((k) => [k.kapasitas, k.weekday, k.weekend, k.holiday].some((v) => v.trim() === ''))) kurang.push('Tipe kamar belum lengkap')
  return kurang
}

export async function mockSimpan(id: number | null, data: DrafPengajuan): Promise<{ id: number }> {
  await jeda()
  const lama = id === null ? undefined : gudang.get(id)
  if (id !== null && !lama) throw new GalatMock(404, 'Penginapan tidak ditemukan.')
  if (lama?.status === 'published') {
    const kurang = yangKurang(data)
    if (kurang.length > 0) throw new GalatMock(422, `Belum lengkap: ${kurang.join(', ')}. Lengkapi dulu atau tarik ke draft.`)
  }
  const nomor = id ?? ++nomorBaru
  gudang.set(nomor, { id: nomor, status: lama?.status ?? 'draft', data: salin({ ...data, setuju: false }) })
  return { id: nomor }
}

export async function mockHapus(id: number): Promise<void> {
  await jeda()
  if (!gudang.delete(id)) throw new GalatMock(404, 'Penginapan tidak ditemukan.')
}
