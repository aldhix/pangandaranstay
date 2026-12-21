// F10 kategori & kawasan. 4a: DATA TIRUAN sementara (dihapus di 4c, diganti fetch ke API).
export type JenisAcuan = 'categories' | 'locations'
export type Acuan = { id: number; name: string; accommodations_count: number }

/** Isian ditolak (422): pesan untuk ditampilkan di bawah isian Nama. */
export class GalatNama extends Error {}
/** Aksi ditolak server (mis. 409 masih dipakai). */
export class GalatAksi extends Error {}

const tiruan: Record<JenisAcuan, Acuan[]> = {
  categories: [
    { id: 1, name: 'Hotel', accommodations_count: 8 },
    { id: 2, name: 'Homestay', accommodations_count: 12 },
    { id: 3, name: 'Villa', accommodations_count: 5 },
    { id: 4, name: 'Guest House', accommodations_count: 0 },
  ],
  locations: [
    { id: 1, name: 'Pantai Pangandaran', accommodations_count: 15 },
    { id: 2, name: 'Batu Karas', accommodations_count: 7 },
    { id: 3, name: 'Madasari', accommodations_count: 3 },
    { id: 4, name: 'Green Canyon', accommodations_count: 0 },
  ],
}
let idBerikut = 100
const jeda = () => new Promise((r) => setTimeout(r, 400))
const urut = (a: Acuan[]) => [...a].sort((x, y) => x.name.localeCompare(y.name, 'id'))

export async function ambilAcuan(jenis: JenisAcuan, search: string): Promise<Acuan[]> {
  await jeda()
  const q = search.trim().toLowerCase()
  return urut(tiruan[jenis].filter((a) => a.name.toLowerCase().includes(q)))
}

function cekNama(jenis: JenisAcuan, name: string, id?: number): string {
  const bersih = name.trim()
  if (!bersih) throw new GalatNama('Nama wajib diisi.')
  if (tiruan[jenis].some((a) => a.id !== id && a.name.toLowerCase() === bersih.toLowerCase())) throw new GalatNama('Nama sudah dipakai.')
  return bersih
}

export async function simpanAcuan(jenis: JenisAcuan, name: string, id?: number): Promise<Acuan> {
  await jeda()
  const bersih = cekNama(jenis, name, id)
  if (id === undefined) {
    const baru = { id: idBerikut++, name: bersih, accommodations_count: 0 }
    tiruan[jenis].push(baru)
    return baru
  }
  const lama = tiruan[jenis].find((a) => a.id === id)
  if (!lama) throw new GalatAksi('Data tidak ditemukan.')
  lama.name = bersih
  return { ...lama }
}

export async function hapusAcuan(jenis: JenisAcuan, id: number): Promise<void> {
  await jeda()
  const a = tiruan[jenis].find((x) => x.id === id)
  if (a && a.accommodations_count > 0) throw new GalatAksi(`Masih dipakai ${a.accommodations_count} penginapan.`)
  tiruan[jenis] = tiruan[jenis].filter((x) => x.id !== id)
}
