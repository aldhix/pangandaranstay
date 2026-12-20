import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { detailKontrak, galatDetailKontrak, pilihanKontrak } from '../test-kontrak.ts'
import type { DetailPenginapan } from '../types/api.ts'
import Detail from './Detail.tsx'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const kamarDeluxe = { id: 2, name: 'Deluxe', capacity: 3, facilities: [], images: [], prices: { weekday: 600000, weekend: 750000, holiday: 950000 } }
const dua: DetailPenginapan = { ...detailKontrak, room_types: [...detailKontrak.room_types, kamarDeluxe] }
const villa: DetailPenginapan = { ...detailKontrak, id: 2, slug: 'villa-karang-hawu', name: 'Villa Karang Hawu' }

type Handler = (slug: string, signal?: AbortSignal | null) => Response | Promise<Response>
let handler: Handler

beforeEach(() => {
  handler = (slug) => (slug === detailKontrak.slug ? json({ data: detailKontrak }) : json(galatDetailKontrak, 404))
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://x')
      if (url.pathname.endsWith('/catalog/options')) return Promise.resolve(json(pilihanKontrak))
      const slug = decodeURIComponent(url.pathname.split('/accommodations/')[1])
      const signal = init?.signal
      return new Promise<Response>((resolve, reject) => {
        const batal = () => reject(new DOMException('Dibatalkan', 'AbortError'))
        if (signal?.aborted) return batal()
        signal?.addEventListener('abort', batal)
        Promise.resolve(handler(slug, signal)).then(resolve, reject)
      })
    }),
  )
})

afterEach(() => vi.unstubAllGlobals())

function tampil(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/" element={<p>Katalog</p>} />
        <Route path="/penginapan/:slug" element={<Detail />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Detail', () => {
  it('menampilkan skeleton lalu data penginapan', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    expect(screen.getByTestId('skeleton-detail')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/Pantai Pangandaran · Jl\. Kidang Pananjung No\. 12/)).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Fasilitas penginapan' })).toHaveTextContent('Wi-Fi')
    expect(screen.getByRole('heading', { name: 'Standar' })).toBeInTheDocument()
    expect(screen.getByText(/Diperbarui 20 Desember 2026/)).toBeInTheDocument()
    expect(screen.getByText(/Tarif bersifat informatif/)).toBeInTheDocument()
  })

  it('judul tab + meta description ikut penginapan, kembali semula saat halaman ditutup', async () => {
    document.title = 'PangandaranStay'
    const meta = document.createElement('meta')
    meta.name = 'description'
    meta.content = 'Default'
    document.head.append(meta)
    const { unmount } = tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    expect(document.title).toBe('Hotel Surya Pantai · PangandaranStay')
    expect(meta.content).toMatch(/^Hotel di Pantai Pangandaran · mulai Rp/)
    unmount()
    expect(document.title).toBe('PangandaranStay')
    expect(meta.content).toBe('Default')
    meta.remove()
  })

  it('memanggil GET /accommodations/{slug} tanpa parameter lain', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    const urls = vi.mocked(fetch).mock.calls.map((c) => String(c[0]))
    expect(urls.some((u) => u.endsWith('/accommodations/hotel-surya-pantai'))).toBe(true)
  })

  it('tautan WhatsApp berisi nama dan Maps buka tab baru', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    const wa = screen.getAllByRole('link', { name: 'WhatsApp' })[0]
    const href = new URL(wa.getAttribute('href') ?? '')
    expect(href.origin + href.pathname).toBe('https://wa.me/6281234567890')
    expect(href.searchParams.get('text')).toBe('Halo, saya lihat Hotel Surya Pantai di PangandaranStay. Mau tanya tarif dan ketersediaan kamar.')
    const maps = screen.getAllByRole('link', { name: 'Buka di Maps' })[0]
    expect(maps).toHaveAttribute('href', detailKontrak.maps_url)
    expect(maps).toHaveAttribute('target', '_blank')
    expect(maps).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('menyorot tarif sesuai ?hari=', async () => {
    handler = () => json({ data: dua })
    tampil('/penginapan/hotel-surya-pantai?hari=weekend')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    const disorot = document.querySelectorAll('[aria-current="true"]')
    expect(disorot).toHaveLength(2) // satu per tipe kamar
    disorot.forEach((el) => expect(el).toHaveTextContent('Weekend'))
  })

  it('tanpa ?hari= tidak ada tarif disorot', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    expect(document.querySelectorAll('[aria-current="true"]')).toHaveLength(0)
  })

  it('kamar tanpa foto tidak menampilkan gambar rusak', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    expect(screen.queryByAltText('Kamar Standar')).not.toBeInTheDocument()
    expect(screen.getByText('Maks. 2 tamu')).toBeInTheDocument()
  })

  it('slug tidak ada (404) → tidak ditemukan + Kembali ke katalog', async () => {
    tampil('/penginapan/tidak-ada')
    expect(await screen.findByRole('heading', { name: 'Penginapan tidak ditemukan' })).toBeInTheDocument()
    const tombol = screen.getAllByRole('button', { name: /Kembali ke katalog/ })
    expect(tombol).toHaveLength(1)
    await userEvent.click(tombol[0])
    await waitFor(() => expect(screen.getByText('Katalog')).toBeInTheDocument())
  })

  it('data kosong (null) → bagian disembunyikan, halaman tidak rusak', async () => {
    const kosong: DetailPenginapan = { ...detailKontrak, description: null, address: null, whatsapp_number: null, maps_url: null, room_types: [] }
    handler = () => json({ data: kosong })
    tampil('/penginapan/hotel-surya-pantai')
    expect(await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })).toBeInTheDocument()
    expect(screen.queryByText(/null/)).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Tentang penginapan' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Buka di Maps' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Harga mulai/)).not.toBeInTheDocument()
    expect(screen.getByText(/Tipe kamar belum tersedia/)).toBeInTheDocument()
  })

  it('maps_url bukan https → tombol Maps tidak tampil', async () => {
    handler = () => json({ data: { ...detailKontrak, maps_url: 'javascript:alert(1)' } })
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    expect(screen.queryByRole('link', { name: 'Buka di Maps' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /WhatsApp/ }).length).toBeGreaterThan(0)
  })

  it('galat server (500) → pesan gagal + Coba lagi', async () => {
    handler = () => json({ message: 'Server Error' }, 500)
    tampil('/penginapan/hotel-surya-pantai')
    expect(await screen.findByRole('alert')).toHaveTextContent('gagal dimuat')
    handler = () => json({ data: detailKontrak })
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })).toBeInTheDocument()
  })

  it('pindah cepat antar-detail → hanya respons slug terakhir yang tampil', async () => {
    let lepasLama: () => void = () => {}
    handler = (slug) => {
      if (slug === 'hotel-surya-pantai') {
        // respons lambat; tetap dibalas walau sudah dibatalkan, untuk menguji pengabaian balasan lama
        return new Promise<Response>((resolve) => {
          lepasLama = () => resolve(json({ data: detailKontrak }))
        })
      }
      return json({ data: villa })
    }
    render(
      <MemoryRouter initialEntries={['/penginapan/hotel-surya-pantai']}>
        <Link to="/penginapan/villa-karang-hawu">Ke villa</Link>
        <Routes>
          <Route path="/penginapan/:slug" element={<Detail />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByTestId('skeleton-detail')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Ke villa' }))
    expect(await screen.findByRole('heading', { name: 'Villa Karang Hawu', level: 1 })).toBeInTheDocument()
    lepasLama()
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.getByRole('heading', { name: 'Villa Karang Hawu', level: 1 })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Hotel Surya Pantai' })).not.toBeInTheDocument()
  })
})
