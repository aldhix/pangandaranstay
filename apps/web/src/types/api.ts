// Tipe respons sesuai Kontrak API di docs/plans.
export type Health = { status: 'ok' }

export type Pilihan = { id: number; name: string }

export type Penginapan = {
  id: number
  slug: string
  name: string
  category: Pilihan
  location: Pilihan
  image: string | null
  price_from: number
  updated_at: string
}

export type MetaHalaman = { current_page: number; last_page: number; per_page: number; total: number }

export type ResponKatalog = { data: Penginapan[]; meta: MetaHalaman }

export type Urutan = 'terbaru' | 'harga_asc' | 'harga_desc'

export type FilterKatalog = { q: string; kategori: string; kawasan: string; urut: Urutan }

export type PilihanKatalog = { categories: Pilihan[]; locations: Pilihan[] }
