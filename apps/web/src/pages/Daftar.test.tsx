import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.tsx'
import { aturSimulasiPengajuan } from '../api/pengajuan.ts'
import { pilihanKontrak } from '../test-kontrak.ts'
import { KUNCI_DRAF } from './Daftar.tsx'

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json(pilihanKontrak))))
  vi.stubGlobal('scrollTo', () => {})
  URL.createObjectURL = vi.fn(() => 'blob:tes')
  URL.revokeObjectURL = vi.fn()
  aturSimulasiPengajuan({ galat: null, tunda: 20 })
  window.history.replaceState(null, '', '/daftar')
})
afterEach(() => {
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
    await u.click(screen.getByRole('checkbox'))
    await u.click(kirim)
    expect(kirim).toBeDisabled()
    expect(await screen.findByRole('heading', { name: 'Pengajuan terkirim' })).toBeInTheDocument()
    expect(screen.getByText('Admin akan menghubungi lewat WhatsApp.')).toBeInTheDocument()
    expect(within(document.body).getByRole('link', { name: /Kembali ke katalog/ })).toHaveAttribute('href', '/')
    expect(localStorage.getItem(KUNCI_DRAF)).toBeNull()
  })

  it('galat 422 dari server tampil di dekat Kirim, isian tetap', async () => {
    aturSimulasiPengajuan({ galat: '422' })
    const u = userEvent.setup()
    render(<App />)
    await isiSampaiPeriksa(u)
    await u.click(screen.getByRole('checkbox'))
    await u.click(screen.getByRole('button', { name: 'Daftarkan penginapan' }))
    expect(await screen.findByText(/Data ditolak: Nomor WhatsApp tidak valid/)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Daftarkan penginapan' })).toBeEnabled())
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(localStorage.getItem(KUNCI_DRAF)).not.toBeNull()
  })

  it('tombol Daftarkan penginapan ada di navbar katalog', async () => {
    window.history.replaceState(null, '', '/')
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ data: [], meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 }, ...pilihanKontrak }))))
    render(<App />)
    expect(await screen.findByRole('link', { name: 'Daftarkan penginapan' })).toHaveAttribute('href', '/daftar')
  })
})
