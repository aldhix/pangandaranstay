// Tipe respons sesuai Kontrak API di docs/plans.
export type Health = { status: 'ok' }

export type Pilihan = { id: number; name: string }
/** F10 admin kategori/kawasan. */
export type JenisAcuan = 'categories' | 'locations'
export type Acuan = Pilihan & { accommodations_count: number }

export type Penginapan = {
  id: number
  slug: string
  name: string
  category: Pilihan
  location: Pilihan
  image: string | null
  price_from: number
  /** F02: terisi bila filter jenis hari dipilih (price_from = tarif hari itu), selain itu null. */
  day_type: OpsiItem | null
  updated_at: string
}

export type MetaHalaman = { current_page: number; last_page: number; per_page: number; total: number }

export type ResponKatalog = { data: Penginapan[]; meta: MetaHalaman }

export type Urutan = 'terbaru' | 'harga_asc' | 'harga_desc'

export type FilterKatalog = {
  q: string
  kategori: string
  kawasan: string
  urut: Urutan
  /** F02 */
  hari: string
  harga: string
  tamu: string
  fasilitas: string[]
}

/** Bagian filter yang diatur di PanelFilter (draf). */
export type DrafFilter = Pick<FilterKatalog, 'hari' | 'harga' | 'tamu' | 'fasilitas'>

export type OpsiItem = { key: string; label: string }
export type RentangHarga = OpsiItem & { min: number | null; max: number | null }
/** F02: opsi filter dari /catalog/options (satu sumber; web tidak menyalin daftarnya). */
export type OpsiFilter = {
  facilities: { accommodation: OpsiItem[]; room: OpsiItem[] }
  price_ranges: RentangHarga[]
  day_types: OpsiItem[]
}

export type PilihanKatalog = { categories: Pilihan[]; locations: Pilihan[] }
/** Respons lengkap GET /catalog/options. */
export type OpsiKatalog = PilihanKatalog & OpsiFilter

/** F03: tarif per jenis hari (kunci = key di day_types). */
/** Admin: draft boleh belum punya tarif (null). */
export type TarifHari = { weekday: number | null; weekend: number | null; holiday: number | null }

export type TipeKamar = {
  id: number
  name: string
  capacity: number | null
  facilities: OpsiItem[]
  images: string[]
  prices: TarifHari
}

/** F03: respons GET /accommodations/{slug}. */
export type DetailPenginapan = {
  id: number
  slug: string
  name: string
  description: string | null
  address: string | null
  maps_url: string | null
  whatsapp_number: string | null
  category: Pilihan
  location: Pilihan
  facilities: OpsiItem[]
  images: string[]
  room_types: TipeKamar[]
  price_from: number
  updated_at: string
}

/** F05 (4a): isian wizard Daftarkan penginapan. Bentuk final mengikuti Kontrak API di 4c. */
export type KamarDraf = {
  uid: string
  /** id asli dari server (kamar lama); kosong untuk kamar baru. */
  id?: number
  nama: string
  kapasitas: string
  weekday: string
  weekend: string
  holiday: string
  fasilitas: string[]
}
export type DrafPengajuan = {
  namaPj: string
  whatsapp: string
  nama: string
  kategori: string
  kawasan: string
  deskripsi: string
  alamat: string
  mapsUrl: string
  fasilitas: string[]
  kamar: KamarDraf[]
  setuju: boolean
}
export type FotoPilihan = { uid: string; file: File; url: string }
export type FotoPengajuan = { penginapan: FotoPilihan[]; kamar: Record<string, FotoPilihan[]> }
export type HasilPengajuan = { id: number }

/** F08 (4a): daftar + tinjau penginapan admin. Sesuai Kontrak API F08. */
export type StatusAdmin = 'pending' | 'published' | 'draft' | 'rejected'
export type PenginapanAdminRingkas = {
  id: number
  name: string
  slug: string
  status: StatusAdmin
  status_label: string
  category: Pilihan
  location: Pilihan
  submitted_at: string
  published_at: string | null
}
/** F12: foto admin; key = 12 hex pertama sha1(path), stabil. Urutan pertama = utama. */
export type FotoAdmin = { key: string; url: string }
export type TipeKamarAdmin = TipeKamar & { photos: FotoAdmin[] }
export type PenginapanAdminDetail = PenginapanAdminRingkas & {
  description: string | null
  address: string | null
  maps_url: string | null
  contact_name: string
  whatsapp_number: string
  facilities: OpsiItem[]
  images: string[]
  photos: FotoAdmin[]
  room_types: TipeKamarAdmin[]
  rejection_reason: string | null
  /** Syarat terbit yang belum terpenuhi; kosong = boleh Publikasikan. */
  missing: string[]
}
export type ResponDaftarAdmin = { data: PenginapanAdminRingkas[]; meta: MetaHalaman }
export type ParamPenginapanAdmin = { status: StatusAdmin | 'all'; search: string; category: string; location: string; page: number }

/** F11: isi form ubah penginapan (dari GET detail F08). */
export type PenginapanUbah = { id: number; status: StatusAdmin; data: DrafPengajuan }
