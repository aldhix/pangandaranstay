import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import { hotelSurya, pilihanKontrak, respon, villaKarang } from './test-kontrak.ts'

type Handler = (url: URL, signal?: AbortSignal | null) => Response | Promise<Response>
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

let handler: Handler
let fetchMock: ReturnType<typeof vi.fn>

const panggilan = (): URL[] => fetchMock.mock.calls.map((c) => new URL(String(c[0]), 'http://x'))
const panggilanKatalog = () => panggilan().filter((u) => u.pathname.endsWith('/accommodations'))

beforeEach(() => {
  handler = (url) => (url.pathname.endsWith('/catalog/options') ? json(pilihanKontrak) : json(respon([hotelSurya, villaKarang])))
  fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://x')
    const signal = init?.signal
    return new Promise<Response>((resolve, reject) => {
      const batal = () => reject(new DOMException('Dibatalkan', 'AbortError'))
      if (signal?.aborted) return batal()
      signal?.addEventListener('abort', batal)
      Promise.resolve(handler(url, signal)).then(resolve, reject)
    })
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  window.history.replaceState(null, '', '/')
})

describe('Beranda', () => {
  it('menampilkan card dari respons API dan jumlah hasil', async () => {
    render(<App />)
    expect(await screen.findByText('Hotel Surya Pantai')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByText('2 penginapan')).toBeInTheDocument()
    expect(screen.getAllByText('mulai').length).toBeGreaterThan(0)
  })

  it('mengirim parameter bawaan tanpa parameter kosong', async () => {
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    const u = panggilanKatalog()[0]
    expect(Object.fromEntries(u.searchParams)).toEqual({ sort: 'terbaru', page: '1', per_page: '12' })
  })

  it('memetakan filter URL ke parameter kontrak', async () => {
    window.history.replaceState(null, '', '/?q=%20villa%20&kategori=2&kawasan=1&urut=harga_asc')
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    const u = panggilanKatalog()[0]
    expect(Object.fromEntries(u.searchParams)).toEqual({
      q: 'villa',
      category_id: '2',
      location_id: '1',
      sort: 'harga_asc',
      page: '1',
      per_page: '12',
    })
  })

  it('kategori/kawasan tidak valid di URL diabaikan, kotak cari maks. 100 huruf', async () => {
    window.history.replaceState(null, '', '/?kategori=abc&kawasan=0')
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    const u = panggilanKatalog()[0]
    expect(u.searchParams.has('category_id')).toBe(false)
    expect(u.searchParams.has('location_id')).toBe(false)
    expect(screen.getByRole('searchbox', { name: 'Cari nama penginapan' })).toHaveAttribute('maxLength', '100')
  })

  it('menu tema bisa dipakai dengan keyboard', async () => {
    render(<App />)
    const tombol = screen.getByRole('button', { name: 'Ganti tema' })
    await userEvent.click(tombol)
    expect(screen.getByRole('menuitemradio', { name: 'Sistem' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitemradio', { name: 'Terang' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(tombol).toHaveFocus()
  })

  it('"Muat lebih banyak" tidak menggandakan card dengan id sama', async () => {
    handler = (url) => {
      if (url.pathname.endsWith('/catalog/options')) return json(pilihanKontrak)
      return url.searchParams.get('page') === '2' ? json(respon([hotelSurya, villaKarang], 2, 2, 3)) : json(respon([hotelSurya], 1, 2, 3))
    }
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    await userEvent.click(screen.getByRole('button', { name: /Muat lebih banyak/ }))
    await screen.findByText('Villa Karang Hawu')
    expect(screen.getAllByText('Hotel Surya Pantai')).toHaveLength(1)
  })

  it('tombol Gelap memasang tema gelap dan diingat', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ganti tema' }))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Gelap' }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('tema')).toBe('gelap')
  })

  it('chip kategori menyimpan pilihan di URL dan memakai category_id', async () => {
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    handler = (url) => (url.pathname.endsWith('/catalog/options') ? json(pilihanKontrak) : json(respon([villaKarang])))
    await userEvent.click(await screen.findByRole('button', { name: 'Villa' }))
    expect(window.location.search).toBe('?kategori=2')
    expect(await screen.findByText('1 penginapan')).toBeInTheDocument()
    expect(screen.queryByText('Hotel Surya Pantai')).not.toBeInTheDocument()
    expect(panggilanKatalog().at(-1)?.searchParams.get('category_id')).toBe('2')
  })

  it('"Muat lebih banyak" memanggil page=2 lalu hilang di halaman terakhir', async () => {
    handler = (url) => {
      if (url.pathname.endsWith('/catalog/options')) return json(pilihanKontrak)
      return url.searchParams.get('page') === '2' ? json(respon([villaKarang], 2, 2, 2)) : json(respon([hotelSurya], 1, 2, 2))
    }
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    await userEvent.click(screen.getByRole('button', { name: /Muat lebih banyak/ }))
    expect(await screen.findByText('Villa Karang Hawu')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(panggilanKatalog().at(-1)?.searchParams.get('page')).toBe('2')
    expect(screen.queryByRole('button', { name: /Muat lebih banyak/ })).not.toBeInTheDocument()
  })

  it('respons kosong menampilkan "Penginapan tidak ditemukan" dan Reset filter memulihkan', async () => {
    window.history.replaceState(null, '', '/?kategori=2')
    handler = (url) => {
      if (url.pathname.endsWith('/catalog/options')) return json(pilihanKontrak)
      return url.searchParams.has('category_id') ? json(respon([])) : json(respon([hotelSurya]))
    }
    render(<App />)
    expect(await screen.findByText('Penginapan tidak ditemukan')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reset filter' }))
    expect(await screen.findByText('Hotel Surya Pantai')).toBeInTheDocument()
    expect(window.location.search).toBe('')
  })

  it('respons 500 menampilkan pesan gagal dan Coba lagi memuat ulang', async () => {
    handler = (url) => (url.pathname.endsWith('/catalog/options') ? json(pilihanKontrak) : json({ message: 'Server Error' }, 500))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Penginapan gagal dimuat')
    handler = (url) => (url.pathname.endsWith('/catalog/options') ? json(pilihanKontrak) : json(respon([hotelSurya])))
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(await screen.findByText('Hotel Surya Pantai')).toBeInTheDocument()
  })

  it('ketik cari cepat: hanya respons terakhir yang tampil', async () => {
    let lepaskanLama: () => void = () => {}
    handler = (url, signal) => {
      if (url.pathname.endsWith('/catalog/options')) return json(pilihanKontrak)
      const q = url.searchParams.get('q')
      if (q === 'hot') {
        // Balasan lama: lambat, dan tetap datang walau sudah dibatalkan.
        return new Promise<Response>((resolve) => {
          lepaskanLama = () => resolve(json(respon([hotelSurya])))
          void signal
        })
      }
      if (q === 'villa') return json(respon([villaKarang]))
      return json(respon([hotelSurya, villaKarang]))
    }
    render(<App />)
    await screen.findByText('2 penginapan')
    const cari = screen.getByRole('searchbox', { name: 'Cari nama penginapan' })
    await userEvent.type(cari, 'hot')
    await waitFor(() => expect(panggilanKatalog().some((u) => u.searchParams.get('q') === 'hot')).toBe(true))
    await userEvent.clear(cari)
    await userEvent.type(cari, 'villa')
    expect(await screen.findByText('1 penginapan')).toBeInTheDocument()
    lepaskanLama()
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.getByText('Villa Karang Hawu')).toBeInTheDocument()
    expect(screen.queryByText('Hotel Surya Pantai')).not.toBeInTheDocument()
  })

  it('image null menampilkan kotak abu-abu dengan ikon, label kategori tetap', async () => {
    render(<App />)
    await screen.findByText('Villa Karang Hawu')
    const kosong = screen.getByTestId('gambar-kosong')
    expect(kosong.querySelector('svg')).not.toBeNull()
    expect(screen.getAllByRole('img', { name: 'Hotel Surya Pantai' })).toHaveLength(1)
    expect(screen.queryByRole('img', { name: 'Villa Karang Hawu' })).not.toBeInTheDocument()
    expect(screen.getAllByText('Villa').length).toBeGreaterThan(0)
  })

  it('F02: filter URL dipetakan ke day_type/price_range/guests/facilities; label hari di card', async () => {
    const weekend = { ...hotelSurya, price_from: 350000, day_type: { key: 'weekend', label: 'Weekend' } }
    handler = (url) => (url.pathname.endsWith('/catalog/options') ? json(pilihanKontrak) : json(respon([weekend])))
    window.history.replaceState(null, '', '/?hari=weekend&harga=300_500&tamu=4&fasilitas=wifi,ac')
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    expect(screen.getByText('Weekend')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filter (5)' })).toBeInTheDocument()
    expect(Object.fromEntries(panggilanKatalog()[0].searchParams)).toEqual({
      day_type: 'weekend',
      price_range: '300_500',
      guests: '4',
      facilities: 'wifi,ac',
      sort: 'terbaru',
      page: '1',
      per_page: '12',
    })
  })

  it('F02: nilai harga/fasilitas yang tak dikenal opsi API diabaikan (tanpa 422)', async () => {
    window.history.replaceState(null, '', '/?harga=mahal&fasilitas=wifi,kolam_ajaib&hari=weekday')
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    const u = panggilanKatalog()
    expect(u).toHaveLength(1)
    expect(u[0].searchParams.get('day_type')).toBe('weekday')
    expect(u[0].searchParams.get('facilities')).toBe('wifi')
    expect(u[0].searchParams.has('price_range')).toBe(false)
  })

  it('F02: "Tampilkan N" memakai meta.total dari per_page=1', async () => {
    handler = (url) => {
      if (url.pathname.endsWith('/catalog/options')) return json(pilihanKontrak)
      return url.searchParams.get('per_page') === '1' ? json(respon([hotelSurya], 1, 7, 7)) : json(respon([hotelSurya, villaKarang]))
    }
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(await screen.findByRole('button', { name: 'Tampilkan 7 penginapan' })).toBeInTheDocument()
  })
})
