import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.tsx'
import { pilihanKontrak } from '../../test-kontrak.ts'

import { detailDraftKontrak, detailTerbitKontrak } from '../../test-kontrak.ts'
import type { PenginapanAdminDetail } from '../../types/api.ts'

// Mock = salinan contoh JSON Kontrak API F11 (docs/plans/2026-12-21-F11-kelola-penginapan.md) + detail F08.
const galat404 = { message: 'Penginapan tidak ditemukan.' }
const galatBelumLengkap = { message: 'Belum lengkap: Tautan Google Maps. Lengkapi dulu atau tarik ke draft.', errors: { missing: ['Tautan Google Maps'] } }
const galatKamar = { message: 'Tarif minimal Rp10.000.', errors: { 'room_types.0.price_weekday': ['Tarif minimal Rp10.000.'] } }
const draftBaru: PenginapanAdminDetail = { ...detailDraftKontrak, id: 40, name: 'Penginapan Baru', maps_url: null, room_types: [{ ...detailDraftKontrak.room_types[0], id: 90, name: 'Standar', capacity: null, prices: { weekday: null, weekend: null, holiday: null } }] }
const draftKosong: PenginapanAdminDetail = { ...detailDraftKontrak, id: 20, name: 'Villa Karang Hijau', maps_url: null, room_types: [{ ...detailDraftKontrak.room_types[0], id: 8, capacity: null, prices: { weekday: null, weekend: null, holiday: null } }] }

type Permintaan = { method: string; path: string; body: unknown }
let permintaan: Permintaan[]
let balasSimpan: () => Response

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status })
const dipanggil = (method: string, pathPrefix: string) => permintaan.filter((p) => p.method === method && p.path.startsWith(pathPrefix))

type Pengguna = ReturnType<typeof userEvent.setup>

beforeEach(() => {
  permintaan = []
  balasSimpan = () => json({ data: draftBaru }, 201)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).replace(/^(https?:\/\/[^/]+)?\/api/, '')
      const method = init?.method ?? 'GET'
      permintaan.push({ method, path, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined })
      await new Promise((r) => setTimeout(r, 40)) // jaringan lambat: skeleton dan tombol nonaktif sempat tampil
      if (path === '/catalog/options') return Promise.resolve(json(pilihanKontrak))
      if (method === 'GET' && path === '/admin/accommodations/26') return Promise.resolve(json({ data: detailTerbitKontrak }))
      if (method === 'GET' && path === '/admin/accommodations/20') return Promise.resolve(json({ data: draftKosong }))
      if (method === 'GET' && path === '/admin/accommodations/40') return Promise.resolve(json({ data: draftBaru }))
      if (method === 'POST' && path === '/admin/accommodations') return Promise.resolve(balasSimpan())
      if (method === 'PUT') return Promise.resolve(balasSimpan())
      if (method === 'DELETE' && path === '/admin/accommodations/26') return Promise.resolve(new Response(null, { status: 204 }))
      return Promise.resolve(json(galat404, 404))
    }),
  )
  vi.stubGlobal('scrollTo', () => {})
  localStorage.setItem('admin_token', '1|abc')
  localStorage.setItem('admin_token_expires_at', new Date(Date.now() + 86_400_000).toISOString())
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

const buka = (path: string) => {
  window.history.replaceState(null, '', path)
  render(<App />)
}
const lanjut = (u: Pengguna) => u.click(screen.getByRole('button', { name: /Lanjut/ }))
const langkah = (u: Pengguna, nama: RegExp) => u.click(screen.getByRole('button', { name: nama }))

describe('Form tambah penginapan', () => {
  it('menampilkan langkah 1 tanpa foto, Turnstile, atau navigasi bebas', async () => {
    buka('/admin/penginapan/baru')
    expect(await screen.findByRole('heading', { name: 'Tambah penginapan' })).toBeInTheDocument()
    expect(await screen.findByLabelText('Nama penginapan')).toHaveValue('')
    expect(screen.getByText('Langkah 1 dari 5')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Langkah formulir' })).not.toBeInTheDocument()
    expect(screen.queryByText(/foto/i)).not.toBeInTheDocument()
  })

  it('nama, kategori, kawasan wajib; langkah lain boleh kosong (draft)', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/baru')
    await screen.findByLabelText('Nama penginapan')
    await lanjut(u)
    expect(screen.getByText(/Nama penginapan wajib diisi/)).toBeInTheDocument()
    expect(screen.getByText('Pilih kategori.')).toBeInTheDocument()
    expect(screen.getByText('Pilih kawasan.')).toBeInTheDocument()
    await u.type(screen.getByLabelText('Nama penginapan'), 'Penginapan Baru')
    await u.selectOptions(screen.getByLabelText('Kategori'), 'Hotel')
    await u.selectOptions(screen.getByLabelText('Kawasan'), 'Pantai Pangandaran')
    await lanjut(u) // lokasi & kontak kosong: lolos
    expect(screen.getByText('Langkah 2 dari 5')).toBeInTheDocument()
    await u.type(screen.getByLabelText(/Link Google Maps/), 'bukan url')
    await lanjut(u)
    expect(screen.getByText('Tempel link Google Maps yang valid.')).toBeInTheDocument()
  })

  it('simpan draft: kamar tanpa tarif/kapasitas lolos, lalu pindah ke halaman tinjau', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/baru')
    await u.type(await screen.findByLabelText('Nama penginapan'), 'Penginapan Baru')
    await u.selectOptions(screen.getByLabelText('Kategori'), 'Hotel')
    await u.selectOptions(screen.getByLabelText('Kawasan'), 'Pantai Pangandaran')
    await lanjut(u)
    await lanjut(u)
    await lanjut(u)
    await u.type(screen.getByLabelText('Nama tipe kamar'), 'Standar')
    await lanjut(u)
    expect(screen.getByRole('heading', { name: 'Periksa data Anda' })).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Simpan' }))
    await vi.waitFor(() => expect(dipanggil('POST', '/admin/accommodations')).toHaveLength(1))
    expect(dipanggil('POST', '/admin/accommodations')[0].body).toEqual({
      name: 'Penginapan Baru',
      category_id: 1,
      location_id: 1,
      description: null,
      address: null,
      maps_url: null,
      contact_name: null,
      whatsapp_number: null,
      facilities: [],
      room_types: [{ id: null, name: 'Standar', capacity: null, price_weekday: null, price_weekend: null, price_holiday: null, facilities: [] }],
    })
    await vi.waitFor(() => expect(window.location.pathname).toBe('/admin/penginapan/40'))
  })
})

describe('Form ubah penginapan', () => {
  it('skeleton lalu isian terisi; langkah bisa dipilih bebas', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/26/ubah')
    expect(await screen.findByTestId('skeleton-form')).toBeInTheDocument()
    expect(await screen.findByLabelText('Nama penginapan')).toHaveValue('Hotel Pasir Putih')
    expect(screen.getByRole('heading', { name: 'Ubah penginapan' })).toBeInTheDocument()
    await langkah(u, /3\. Fasilitas/)
    expect(screen.getByRole('button', { name: 'Wi-Fi' })).toHaveAttribute('aria-pressed', 'true')
    await langkah(u, /4\. Tipe kamar/)
    expect(screen.getByLabelText('Nama tipe kamar')).toHaveValue('Kamar Deluxe')
    expect(screen.getByLabelText('Tarif weekday (Rp/malam)')).toHaveValue(350000)
  })

  it('id tidak ada: pesan dan jalan keluar', async () => {
    buka('/admin/penginapan/999/ubah')
    expect(await screen.findByText('Penginapan tidak ditemukan.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kembali' })).toBeInTheDocument()
  })

  it('pindah langkah tidak menghapus isian', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/26/ubah')
    const nama = await screen.findByLabelText('Nama penginapan')
    await u.clear(nama)
    await u.type(nama, 'Nama Baru')
    await langkah(u, /2\. Lokasi/)
    await u.type(screen.getByLabelText(/Nomor WhatsApp/), '9')
    await langkah(u, /1\. Info dasar/)
    expect(screen.getByLabelText('Nama penginapan')).toHaveValue('Nama Baru')
    await langkah(u, /2\. Lokasi/)
    expect(screen.getByLabelText(/Nomor WhatsApp/)).toHaveValue('62812345678909')
  })

  it('klik ganda Simpan hanya mengirim satu kali; tombol nonaktif saat mengirim', async () => {
    const u = userEvent.setup()
    balasSimpan = () => json({ data: draftKosong })
    buka('/admin/penginapan/20/ubah')
    await screen.findByLabelText('Nama penginapan')
    await langkah(u, /5\. Periksa/)
    const simpan = screen.getByRole('button', { name: 'Simpan' })
    await u.dblClick(simpan)
    expect(simpan).toBeDisabled()
    await vi.waitFor(() => expect(window.location.pathname).toBe('/admin/penginapan/20'))
    expect(permintaan.filter((p) => p.method === 'PUT')).toHaveLength(1)
    expect(dipanggil('PUT', '/admin/accommodations/20')[0].body).toMatchObject({ room_types: [{ id: 8, capacity: null, price_weekday: null }] })
  })

  it('terbit + Maps dikosongkan: 422 "Belum lengkap" tampil dekat Simpan dan hilang saat isian diubah', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/26/ubah')
    balasSimpan = () => json(galatBelumLengkap, 422)
    await screen.findByLabelText('Nama penginapan')
    await langkah(u, /2\. Lokasi/)
    await u.clear(screen.getByLabelText(/Link Google Maps/))
    await langkah(u, /5\. Periksa/)
    await u.click(screen.getByRole('button', { name: 'Simpan' }))
    const pesan = await screen.findByText('Belum lengkap: Tautan Google Maps. Lengkapi dulu atau tarik ke draft.')
    expect(pesan).toHaveAttribute('role', 'alert')
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeEnabled()
    expect(window.location.pathname).toBe('/admin/penginapan/26/ubah')
    await langkah(u, /2\. Lokasi/)
    await u.type(screen.getByLabelText(/Link Google Maps/), 'https://maps.app.goo.gl/x')
    await langkah(u, /5\. Periksa/)
    expect(screen.queryByText(/Belum lengkap: Tautan/)).not.toBeInTheDocument()
  })

  it('422 isian kamar: pesan tampil di isian tarif kamar dan langkah dibuka', async () => {
    const u = userEvent.setup()
    balasSimpan = () => json(galatKamar, 422)
    buka('/admin/penginapan/26/ubah')
    await screen.findByLabelText('Nama penginapan')
    await langkah(u, /5\. Periksa/)
    await u.click(screen.getByRole('button', { name: 'Simpan' }))
    expect(await screen.findByText('Tarif minimal Rp10.000.', { selector: 'p, span, div' })).toBeInTheDocument()
    expect(screen.getByLabelText('Tarif weekday (Rp/malam)')).toBeInvalid()
    expect(screen.getByText('Langkah 4 dari 5')).toBeInTheDocument()
  })

  it('tipe kamar: tambah dan hapus, minimal 1', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/26/ubah')
    await screen.findByLabelText('Nama penginapan')
    await langkah(u, /4\. Tipe kamar/)
    expect(screen.queryByRole('button', { name: /Hapus tipe kamar/ })).not.toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: /Tambah tipe kamar/ }))
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    await u.click(screen.getByRole('button', { name: /Hapus tipe kamar 2/ }))
    expect(screen.getAllByRole('tab')).toHaveLength(1)
    await u.click(screen.getByText(/Lainnya/))
    expect(within(screen.getByRole('group', { name: 'Fasilitas kamar' })).getByRole('button', { name: 'AC' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('Hapus penginapan', () => {
  it('Hapus dari halaman tinjau: DELETE lalu kembali ke daftar', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/26')
    await screen.findByRole('heading', { name: 'Hotel Pasir Putih' })
    await u.click(screen.getByRole('button', { name: /Menu aksi|Aksi lain/ }))
    await u.click(await screen.findByRole('menuitem', { name: 'Hapus' }))
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    await vi.waitFor(() => expect(dipanggil('DELETE', '/admin/accommodations/26')).toHaveLength(1))
    await vi.waitFor(() => expect(window.location.pathname).toBe('/admin/penginapan'))
  })
})
