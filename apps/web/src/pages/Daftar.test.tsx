import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.tsx'
import { pilihanKontrak } from '../test-kontrak.ts'
import { KUNCI_DRAF } from './Daftar.tsx'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

// Salinan persis contoh JSON Kontrak API F05 (docs/plans/2026-12-20-F05-daftar-penginapan.md).
const r201 = { data: { id: 12 } }
const r422 = { message: 'Nomor WhatsApp tidak valid.', errors: { whatsapp_number: ['Nomor WhatsApp tidak valid.'] } }
const r422Turnstile = { message: 'Verifikasi anti-spam gagal, coba lagi.', errors: { turnstile_token: ['Verifikasi anti-spam gagal, coba lagi.'] } }
const r429 = { message: 'Terlalu banyak percobaan. Coba lagi sebentar.' }

type Balasan = { status: number; body: unknown }
let balasan: Balasan = { status: 201, body: r201 }
let kirimanPost: { url: string; body: FormData }[] = []
const resetTurnstile = vi.fn()
let nomorToken = 0

function pasangFetch() {
  kirimanPost = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        kirimanPost.push({ url, body: init.body as FormData })
        return new Promise<Response>((res) => setTimeout(() => res(json(balasan.body, balasan.status)), 20))
      }
      return Promise.resolve(json(pilihanKontrak))
    }),
  )
}

beforeEach(() => {
  pasangFetch()
  balasan = { status: 201, body: r201 }
  nomorToken = 0
  resetTurnstile.mockClear()
  window.turnstile = {
    render: (_el, opsi) => {
      const cb = opsi.callback as (t: string) => void
      queueMicrotask(() => cb(`token-uji-${++nomorToken}`))
      return 'w1'
    },
    reset: (id) => {
      resetTurnstile(id)
    },
    remove: () => {},
  }
  vi.stubGlobal('scrollTo', () => {})
  URL.createObjectURL = vi.fn(() => 'blob:tes')
  URL.revokeObjectURL = vi.fn()
  window.history.replaceState(null, '', '/daftar')
})
afterEach(() => {
  delete window.turnstile
  vi.unstubAllGlobals()
  localStorage.clear()
})

const lanjut = (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole('button', { name: /Lanjut/ }))
const foto = (nama = 'a.jpg', type = 'image/jpeg', size = 1000) => new File([new Uint8Array(size)], nama, { type })

async function isiSampaiPeriksa(u: ReturnType<typeof userEvent.setup>) {
  await u.type(await screen.findByLabelText(/Nama penanggung jawab/), 'Budi')
  await u.type(screen.getByLabelText(/Nomor WhatsApp/), '0812 3456 7890')
  await lanjut(u)
  await u.type(screen.getByLabelText(/Nama penginapan/), 'Villa Karang')
  await u.selectOptions(screen.getByLabelText(/Kategori/), '2')
  await u.selectOptions(screen.getByLabelText(/Kawasan/), '1')
  await u.type(screen.getByLabelText(/Deskripsi/), 'Villa dekat pantai barat dengan kolam renang.')
  await lanjut(u)
  await u.type(screen.getByLabelText(/Alamat lengkap/), 'Jl. Pantai No. 1')
  await u.type(screen.getByLabelText(/Link Google Maps/), 'https://maps.app.goo.gl/abc')
  await lanjut(u)
  await u.upload(screen.getByLabelText(/Tambah foto penginapan/i), foto())
  await lanjut(u)
  await u.type(screen.getByLabelText(/Nama tipe kamar/), 'Deluxe')
  await u.type(screen.getByLabelText(/Kapasitas/), '2')
  await u.type(screen.getByLabelText(/Tarif weekday/), '400000')
  await u.type(screen.getByLabelText(/Tarif weekend/), '500000')
  await u.type(screen.getByLabelText(/Tarif libur/), '600000')
  await lanjut(u)
}

describe('Daftar penginapan', () => {
  it('menampilkan skeleton lalu Langkah 1 dari 6', async () => {
    render(<App />)
    expect(screen.getByTestId('skeleton-form')).toBeInTheDocument()
    expect(await screen.findByText('Langkah 1 dari 6')).toBeInTheDocument()
  })

  it('Lanjut ditolak dengan pesan di dekat isian, pesan hilang saat diubah', async () => {
    const u = userEvent.setup()
    render(<App />)
    await screen.findByText('Langkah 1 dari 6')
    await lanjut(u)
    expect(screen.getByText('Nama penanggung jawab wajib diisi.')).toBeInTheDocument()
    expect(screen.getByText(/Nomor WhatsApp tidak valid/)).toBeInTheDocument()
    expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument()
    await u.type(screen.getByLabelText(/Nama penanggung jawab/), 'B')
    expect(screen.queryByText('Nama penanggung jawab wajib diisi.')).not.toBeInTheDocument()
  })

  it('menyimpan draf teks di browser dan memulihkannya; Kembali tidak menghapus isian', async () => {
    const u = userEvent.setup()
    const { unmount } = render(<App />)
    await u.type(await screen.findByLabelText(/Nama penanggung jawab/), 'Budi')
    await u.type(screen.getByLabelText(/Nomor WhatsApp/), '081234567890')
    await lanjut(u)
    expect(await screen.findByText('Langkah 2 dari 6')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: /Kembali/ }))
    expect(screen.getByLabelText(/Nama penanggung jawab/)).toHaveValue('Budi')
    await lanjut(u)
    unmount()
    expect(JSON.parse(localStorage.getItem(KUNCI_DRAF) ?? '{}').data.namaPj).toBe('Budi')
    render(<App />)
    expect(await screen.findByText('Langkah 2 dari 6')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: /Kembali/ }))
    expect(screen.getByLabelText(/Nama penanggung jawab/)).toHaveValue('Budi')
  })

  it('menolak foto bertipe salah atau > 5 MB', async () => {
    const u = userEvent.setup({ applyAccept: false })
    localStorage.setItem(KUNCI_DRAF, JSON.stringify({ langkah: 4, data: {} }))
    render(<App />)
    const input = await screen.findByLabelText(/Tambah foto penginapan/i)
    await u.upload(input, foto('a.gif', 'image/gif'))
    expect(screen.getByText(/hanya foto JPG, PNG, atau WebP/)).toBeInTheDocument()
    await u.upload(input, foto('b.jpg', 'image/jpeg', 5 * 1024 * 1024 + 1))
    expect(screen.getByText(/maksimal 5 MB/)).toBeInTheDocument()
    await u.upload(input, foto('c.png', 'image/png'))
    expect(screen.getByAltText('Foto 1')).toBeInTheDocument()
    expect(screen.getByText('Utama')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Hapus foto 1' }))
    expect(screen.queryByAltText('Foto 1')).not.toBeInTheDocument()
  })

  it('alur penuh: Kirim ditolak tanpa persetujuan, lalu layar sukses dan draf terhapus', async () => {
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    expect(screen.getByText('Langkah 6 dari 6')).toBeInTheDocument()
    expect(screen.getByText('Villa Karang')).toBeInTheDocument()
    const kirim = screen.getByRole('button', { name: 'Daftarkan penginapan' })
    await u.click(kirim)
    expect(screen.getByText('Centang persetujuan sebelum mengirim.')).toBeInTheDocument()
    expect(kirimanPost).toHaveLength(0)
    await u.click(screen.getByRole('checkbox'))
    await u.click(kirim)
    expect(kirim).toBeDisabled()
    expect(await screen.findByRole('heading', { name: 'Pengajuan terkirim' })).toBeInTheDocument()
    expect(screen.getByText('Admin akan menghubungi lewat WhatsApp.')).toBeInTheDocument()
    expect(within(document.body).getByRole('link', { name: /Kembali ke katalog/ })).toHaveAttribute('href', '/')
    expect(localStorage.getItem(KUNCI_DRAF)).toBeNull()
  }, 15_000) // alur 6 langkah: longgar saat check.sh berjalan paralel

  it('klik Kirim dua kali cepat = 1 permintaan; body multipart sesuai kontrak', async () => {
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    const kirim = screen.getByRole('button', { name: 'Daftarkan penginapan' })
    await u.dblClick(kirim)
    await screen.findByRole('heading', { name: 'Pengajuan terkirim' })
    expect(kirimanPost).toHaveLength(1)
    expect(kirimanPost[0].url).toBe('/api/submissions')
    const f = kirimanPost[0].body
    expect(f.get('contact_name')).toBe('Budi')
    expect(f.get('whatsapp_number')).toBe('0812 3456 7890')
    expect(f.get('name')).toBe('Villa Karang')
    expect(f.get('category_id')).toBe('2')
    expect(f.get('location_id')).toBe('1')
    expect(f.get('description')).toBe('Villa dekat pantai barat dengan kolam renang.')
    expect(f.get('address')).toBe('Jl. Pantai No. 1')
    expect(f.get('maps_url')).toBe('https://maps.app.goo.gl/abc')
    expect(f.getAll('images[]')).toHaveLength(1)
    expect(f.get('room_types[0][name]')).toBe('Deluxe')
    expect(f.get('room_types[0][capacity]')).toBe('2')
    expect(f.get('room_types[0][price_weekday]')).toBe('400000')
    expect(f.get('room_types[0][price_weekend]')).toBe('500000')
    expect(f.get('room_types[0][price_holiday]')).toBe('600000')
    expect(f.get('consent')).toBe('1')
    expect(f.get('turnstile_token')).toBe('token-uji-1')
    expect(f.has('status')).toBe(false)
  })

  it('422 dari server tampil di dekat Kirim, isian tetap, widget di-reset', async () => {
    balasan = { status: 422, body: r422 }
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    await u.click(screen.getByRole('button', { name: 'Daftarkan penginapan' }))
    expect(await screen.findByText(/Data ditolak: Nomor WhatsApp tidak valid/)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Daftarkan penginapan' })).toBeEnabled())
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(localStorage.getItem(KUNCI_DRAF)).not.toBeNull()
    await waitFor(() => expect(resetTurnstile).toHaveBeenCalledTimes(1))
  })

  it('422 Turnstile: pesan server tampil, widget di-reset', async () => {
    balasan = { status: 422, body: r422Turnstile }
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    await u.click(screen.getByRole('button', { name: 'Daftarkan penginapan' }))
    expect(await screen.findByText('Verifikasi anti-spam gagal, coba lagi.')).toBeInTheDocument()
    await waitFor(() => expect(resetTurnstile).toHaveBeenCalledTimes(1))
    expect(localStorage.getItem(KUNCI_DRAF)).not.toBeNull()
  })

  it('429 tampil di dekat Kirim, isian tetap', async () => {
    balasan = { status: 429, body: r429 }
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    await u.click(screen.getByRole('button', { name: 'Daftarkan penginapan' }))
    expect(await screen.findByText('Terlalu banyak percobaan. Coba lagi sebentar.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(localStorage.getItem(KUNCI_DRAF)).not.toBeNull()
  })

  it('galat server lain: pesan umum, isian tetap', async () => {
    balasan = { status: 500, body: {} }
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    await u.click(screen.getByRole('button', { name: 'Daftarkan penginapan' }))
    expect(await screen.findByText(/Pengajuan gagal dikirim/)).toBeInTheDocument()
  })

  it('Turnstile belum selesai: Kirim ditolak dengan pesan jelas, tanpa permintaan', async () => {
    window.turnstile = { render: () => 'w1', reset: () => {}, remove: () => {} }
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    await u.click(screen.getByRole('button', { name: 'Daftarkan penginapan' }))
    expect(await screen.findByText(/Selesaikan verifikasi keamanan/)).toBeInTheDocument()
    expect(kirimanPost).toHaveLength(0)
  })

  it('tombol Daftarkan penginapan ada di navbar katalog', async () => {
    window.history.replaceState(null, '', '/')
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ data: [], meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 }, ...pilihanKontrak }))))
    render(<App />)
    expect(await screen.findByRole('link', { name: 'Daftarkan penginapan' })).toHaveAttribute('href', '/daftar')
  })

  it('membatasi 8 foto penginapan, 5 tipe kamar, 2 foto per kamar', async () => {
    const u = userEvent.setup({ applyAccept: false })
    localStorage.setItem(KUNCI_DRAF, JSON.stringify({ langkah: 4, data: {} }))
    const { unmount } = render(<App />)
    const input = await screen.findByLabelText(/Tambah foto penginapan/i)
    await u.upload(input, Array.from({ length: 9 }, (_, i) => foto(`p${i}.jpg`)))
    expect(screen.getByText('Maksimal 8 foto.')).toBeInTheDocument()
    expect(screen.getByAltText('Foto 8')).toBeInTheDocument()
    expect(screen.queryByAltText('Foto 9')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Tambah foto penginapan/i)).not.toBeInTheDocument()
    unmount()

    localStorage.setItem(KUNCI_DRAF, JSON.stringify({ langkah: 5, data: {} }))
    render(<App />)
    const tambah = await screen.findByRole('button', { name: /Tambah tipe kamar/ })
    for (let i = 0; i < 4; i++) await u.click(screen.getByRole('button', { name: /Tambah tipe kamar/ }))
    expect(tambah).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tambah tipe kamar/ })).not.toBeInTheDocument()
    await u.click(screen.getByText(/Lainnya \(fasilitas dan foto kamar\)/))
    await u.upload(screen.getByLabelText(/Tambah foto kamar/i), Array.from({ length: 3 }, (_, i) => foto(`k${i}.jpg`)))
    expect(screen.getByText('Maksimal 2 foto.')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Tambah foto kamar/i)).not.toBeInTheDocument()
  })

  it('link Maps harus https dan berdomain Google, sama dengan server', async () => {
    const u = userEvent.setup()
    localStorage.setItem(KUNCI_DRAF, JSON.stringify({ langkah: 3, data: { alamat: 'Jl. Pantai No. 1' } }))
    render(<App />)
    const maps = await screen.findByLabelText(/Link Google Maps/)
    await u.type(maps, 'http://maps.google.com/x')
    await lanjut(u)
    expect(screen.getByText('Tempel link Google Maps yang valid.')).toBeInTheDocument()
    await u.clear(maps)
    await u.type(maps, 'https://www.google.com/maps/place/x')
    await lanjut(u)
    expect(await screen.findByText('Langkah 4 dari 6')).toBeInTheDocument()
  })
})
