import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.tsx'
import { pilihanKontrak } from '../../test-kontrak.ts'

// Data tiruan 4a dibungkus agar jumlah panggilan simpan bisa dihitung.
vi.mock('../../mocks/penginapanForm.ts', async (asli) => {
  const m = await asli<typeof import('../../mocks/penginapanForm.ts')>()
  return { ...m, mockSimpan: vi.fn(m.mockSimpan) }
})
import { mockSimpan } from '../../mocks/penginapanForm.ts'

type Pengguna = ReturnType<typeof userEvent.setup>

beforeEach(() => {
  vi.mocked(mockSimpan).mockClear()
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      return Promise.resolve(new Response(JSON.stringify(url.endsWith('/catalog/options') ? pilihanKontrak : { message: 'Penginapan tidak ditemukan.' }), { status: url.endsWith('/catalog/options') ? 200 : 404 }))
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
    await vi.waitFor(() => expect(mockSimpan).toHaveBeenCalledTimes(1))
    expect(vi.mocked(mockSimpan).mock.calls[0][0]).toBeNull()
    await vi.waitFor(() => expect(window.location.pathname).toMatch(/^\/admin\/penginapan\/\d+$/))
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
    expect(screen.getByLabelText('Nama tipe kamar')).toHaveValue('Deluxe')
    expect(screen.getByLabelText('Tarif weekday (Rp/malam)')).toHaveValue(450000)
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
    expect(screen.getByLabelText(/Nomor WhatsApp/)).toHaveValue('0812345678909')
  })

  it('klik ganda Simpan hanya mengirim satu kali; tombol nonaktif saat mengirim', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/20/ubah')
    await screen.findByLabelText('Nama penginapan')
    await langkah(u, /5\. Periksa/)
    const simpan = screen.getByRole('button', { name: 'Simpan' })
    await u.dblClick(simpan)
    expect(simpan).toBeDisabled()
    await vi.waitFor(() => expect(window.location.pathname).toBe('/admin/penginapan/20'))
    expect(mockSimpan).toHaveBeenCalledTimes(1)
    expect(vi.mocked(mockSimpan).mock.calls[0][0]).toBe(20)
  })

  it('terbit + Maps dikosongkan: 422 "Belum lengkap" tampil dekat Simpan dan hilang saat isian diubah', async () => {
    const u = userEvent.setup()
    buka('/admin/penginapan/26/ubah')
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
