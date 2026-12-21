import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.tsx'
import { resetMock } from '../../mocks/penginapanAdmin.ts'
import { pilihanKontrak } from '../../test-kontrak.ts'

// Aksi tiruan butuh jeda; beri waktu ekstra agar tidak goyah saat CPU sibuk.
const LAMA = { timeout: 4000 }

beforeEach(() => {
  resetMock()
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify(pilihanKontrak), { status: 200 }))))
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

describe('Daftar penginapan admin', () => {
  it('membuka tab Menunggu tinjauan dengan skeleton lalu daftar', async () => {
    buka('/admin/penginapan')
    expect(await screen.findByTestId('skeleton-daftar')).toBeInTheDocument()
    expect(await screen.findByText('Homestay Pondok Bambu')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Menunggu tinjauan' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByText('Hotel Pasir Putih')).not.toBeInTheDocument()
  })

  it('ganti tab ke Semua menampilkan paginasi 15 per halaman', async () => {
    const user = userEvent.setup()
    buka('/admin/penginapan')
    await screen.findByText('Homestay Pondok Bambu')
    await user.click(screen.getByRole('tab', { name: 'Semua' }))
    expect(await screen.findByText(/Halaman 1 dari 2/)).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(16) // kepala + 15
    await user.click(screen.getByRole('button', { name: 'Halaman berikutnya' }))
    expect(await screen.findByText(/Halaman 2 dari 2/)).toBeInTheDocument()
  })

  it('menampilkan "Belum ada penginapan." bila kosong', async () => {
    buka('/admin/penginapan?status=pending&search=zzz')
    expect(await screen.findByText('Belum ada penginapan.')).toBeInTheDocument()
  })

  it('klik baris membuka halaman tinjau', async () => {
    const user = userEvent.setup()
    buka('/admin/penginapan')
    await user.click(await screen.findByRole('link', { name: 'Villa Karang Hijau' }))
    expect(await screen.findByRole('heading', { name: 'Villa Karang Hijau' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/penginapan/30')
  })

  it('kartu dashboard menaut ke daftar per status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ data: { counts: [{ status: 'pending', label: 'Menunggu tinjauan', total: 5 }], recent: [{ id: 31, name: 'Homestay Pondok Bambu', location: 'Batu Karas', submitted_at: '2026-12-21T02:15:00Z' }] } })),
        ),
      ),
    )
    buka('/admin')
    const kartu = await screen.findByTestId('jumlah-pending')
    expect(kartu).toHaveAttribute('href', '/admin/penginapan?status=pending')
    expect(within(await screen.findByRole('link', { name: /Homestay Pondok Bambu/ })).getByText('Batu Karas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Homestay Pondok Bambu/ })).toHaveAttribute('href', '/admin/penginapan/31')
  })
})

describe('Tinjau penginapan admin', () => {
  const tombol = (nama: string) => screen.queryByRole('button', { name: nama })
  const tunggu = async (id: number, nama: string) => {
    buka(`/admin/penginapan/${id}`)
    await screen.findByRole('heading', { name: nama })
  }

  it('pending: Publikasikan + Tolak', async () => {
    await tunggu(31, 'Homestay Pondok Bambu')
    expect(tombol('Publikasikan')).toBeEnabled()
    expect(tombol('Tolak')).toBeInTheDocument()
    expect(tombol('Tarik ke draft')).not.toBeInTheDocument()
    expect(tombol('Pindah ke draft')).not.toBeInTheDocument()
  })

  it('published: hanya Tarik ke draft', async () => {
    await tunggu(26, 'Hotel Pasir Putih')
    expect(tombol('Tarik ke draft')).toBeInTheDocument()
    expect(tombol('Publikasikan')).not.toBeInTheDocument()
    expect(tombol('Tolak')).not.toBeInTheDocument()
  })

  it('draft: hanya Publikasikan', async () => {
    await tunggu(20, 'Hotel Karang Taman')
    expect(tombol('Publikasikan')).toBeInTheDocument()
    expect(tombol('Tolak')).not.toBeInTheDocument()
    expect(tombol('Tarik ke draft')).not.toBeInTheDocument()
  })

  it('rejected: hanya Pindah ke draft + alasan tampil', async () => {
    await tunggu(17, 'Villa Angin Barat')
    expect(tombol('Pindah ke draft')).toBeInTheDocument()
    expect(tombol('Publikasikan')).not.toBeInTheDocument()
    expect(screen.getByText('Foto tidak sesuai dengan lokasi.')).toBeInTheDocument()
  })

  it('belum lengkap: Publikasikan nonaktif + daftar kurang', async () => {
    await tunggu(29, 'Hotel Ombak Biru')
    expect(tombol('Publikasikan')).toBeDisabled()
    expect(screen.getByText('Belum lengkap:')).toBeInTheDocument()
    expect(screen.getByText('Tautan Google Maps')).toBeInTheDocument()
  })

  it('Tolak membuka dialog alasan; Batal menutup, isi tetap; Tolak mengubah status', async () => {
    const user = userEvent.setup()
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(tombol('Tolak')!)
    const dialog = screen.getByRole('dialog', { name: 'Tolak pengajuan' })
    await user.type(within(dialog).getByLabelText(/Alasan penolakan/), 'Foto buram')
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(tombol('Tolak')!)
    const lagi = screen.getByRole('dialog', { name: 'Tolak pengajuan' })
    expect(within(lagi).getByLabelText(/Alasan penolakan/)).toHaveValue('Foto buram')
    await user.click(within(lagi).getByRole('button', { name: 'Tolak' }))
    expect(await screen.findByText('Ditolak', { selector: 'span' }, LAMA)).toBeInTheDocument()
    expect(screen.getByText('Foto buram')).toBeInTheDocument()
    expect(tombol('Pindah ke draft')).toBeInTheDocument()
  })

  it('Publikasikan mengubah status jadi Terbit', async () => {
    const user = userEvent.setup()
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(tombol('Publikasikan')!)
    expect(await screen.findByText('Terbit', { selector: 'span' }, LAMA)).toBeInTheDocument()
    expect(tombol('Tarik ke draft')).toBeInTheDocument()
  })

  it('Tarik ke draft meminta konfirmasi', async () => {
    const user = userEvent.setup()
    await tunggu(26, 'Hotel Pasir Putih')
    await user.click(tombol('Tarik ke draft')!)
    const dialog = screen.getByRole('dialog', { name: 'Tarik ke draft?' })
    await user.click(within(dialog).getByRole('button', { name: 'Tarik ke draft' }))
    expect(await screen.findByText('Draft', { selector: 'span' }, LAMA)).toBeInTheDocument()
    expect(tombol('Publikasikan')).toBeInTheDocument()
  })

  it('id tak ada: pesan tidak ditemukan + Kembali', async () => {
    buka('/admin/penginapan/999')
    expect(await screen.findByText('Penginapan tidak ditemukan.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Kembali ke daftar/ })).toBeInTheDocument()
  })
})
