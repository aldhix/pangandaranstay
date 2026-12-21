import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.tsx'
import {
  daftarKosongKontrak,
  daftarPendingKontrak,
  daftarSemuaKontrak,
  detailDitolakKontrak,
  detailDraftKontrak,
  detailPendingKontrak,
  detailTerbitBaruKontrak,
  detailTerbitKontrak,
  detailTidakLengkapKontrak,
  galatAlasanKontrak,
  galatFotoKontrak,
  galatKonflikKontrak,
  galatPublishKontrak,
  galatTidakDitemukanKontrak,
  pilihanKontrak,
} from '../../test-kontrak.ts'

type Panggilan = { method: string; url: URL; body: unknown }
type Jawab = { status?: number; body: unknown }
let panggilan: Panggilan[]
let jawab: (p: Panggilan) => Jawab | undefined

const dashboardKontrak = {
  data: {
    counts: [{ status: 'pending', label: 'Menunggu tinjauan', total: 5 }],
    recent: [{ id: 31, name: 'Homestay Pondok Bambu', location: 'Batu Karas', submitted_at: '2026-12-21T02:15:00Z' }],
  },
}

const detailPer: Record<string, unknown> = {
  '31': detailPendingKontrak,
  '30': detailTidakLengkapKontrak,
  '26': detailTerbitKontrak,
  '20': detailDraftKontrak,
  '17': { ...detailDitolakKontrak, id: 17 },
}

function stubFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const p: Panggilan = { method: init?.method ?? 'GET', url: new URL(String(input), 'http://api.test'), body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body }
      panggilan.push(p)
      const khusus = jawab(p)
      let r: Jawab
      if (khusus) r = khusus
      else if (p.url.pathname.endsWith('/catalog/options')) r = { body: pilihanKontrak }
      else if (p.url.pathname.endsWith('/admin/dashboard')) r = { body: dashboardKontrak }
      else if (p.url.pathname.endsWith('/admin/accommodations')) r = { body: p.url.searchParams.get('status') === 'all' ? daftarSemuaKontrak : daftarPendingKontrak }
      else {
        const id = p.url.pathname.split('/').find((_s, i, a) => a[i - 1] === 'accommodations') ?? ''
        r = id in detailPer ? { body: { data: detailPer[id] } } : { status: 404, body: galatTidakDitemukanKontrak }
      }
      return Promise.resolve(new Response(JSON.stringify(r.body), { status: r.status ?? 200 }))
    }),
  )
}

beforeEach(() => {
  panggilan = []
  jawab = () => undefined
  stubFetch()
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
const daftarPanggilan = () => panggilan.filter((p) => p.url.pathname === '/api/admin/accommodations')

describe('Daftar penginapan admin', () => {
  it('membuka tab Menunggu tinjauan dengan skeleton lalu daftar, query sesuai kontrak', async () => {
    buka('/admin/penginapan')
    expect(await screen.findByTestId('skeleton-daftar')).toBeInTheDocument()
    expect(await screen.findByText('Homestay Pondok Bambu')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Menunggu tinjauan' })).toHaveAttribute('aria-selected', 'true')
    const p = daftarPanggilan()[0]
    expect(p.url.search).toBe('?status=pending&page=1') // nilai kosong tidak dikirim
    expect(p.url.pathname).toBe('/api/admin/accommodations')
    expect(screen.queryByText('Hotel Pasir Putih')).not.toBeInTheDocument()
  })

  it('mengirim Bearer token', async () => {
    const f = vi.mocked(fetch)
    buka('/admin/penginapan')
    await screen.findByText('Homestay Pondok Bambu')
    const kepala = f.mock.calls.find(([u]) => String(u).includes('/admin/accommodations'))?.[1]?.headers as Record<string, string>
    expect(kepala.Authorization).toBe('Bearer 1|abc')
  })

  it('filter, cari, dan halaman dikirim dengan nama parameter kontrak', async () => {
    buka('/admin/penginapan?status=all&search=bambu&category=3&location=2&page=2')
    await screen.findByText('Homestay Pondok Bambu')
    expect(Object.fromEntries(daftarPanggilan()[0].url.searchParams)).toEqual({ status: 'all', search: 'bambu', category: '3', location: '2', page: '2' })
  })

  it('ganti tab ke Semua memanggil status=all dan menampilkan paginasi dari meta', async () => {
    const user = userEvent.setup()
    buka('/admin/penginapan')
    await screen.findByText('Homestay Pondok Bambu')
    await user.click(screen.getByRole('tab', { name: 'Semua' }))
    expect(await screen.findByText(/Halaman 1 dari 2/)).toBeInTheDocument()
    expect(daftarPanggilan().at(-1)?.url.searchParams.get('status')).toBe('all')
    expect(screen.getByText('Terbit', { selector: 'span' })).toBeInTheDocument() // status_label dari API
  })

  it('menampilkan "Belum ada penginapan." bila kosong', async () => {
    jawab = (p) => (p.url.pathname.endsWith('/admin/accommodations') ? { body: daftarKosongKontrak } : undefined)
    buka('/admin/penginapan?search=zzz')
    expect(await screen.findByText('Belum ada penginapan.')).toBeInTheDocument()
  })

  it('401 menghapus token dan membuka login', async () => {
    jawab = (p) => (p.url.pathname.endsWith('/admin/accommodations') ? { status: 401, body: { message: 'Unauthenticated.' } } : undefined)
    buka('/admin/penginapan')
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    expect(localStorage.getItem('admin_token')).toBeNull()
  })

  it('klik baris membuka halaman tinjau', async () => {
    const user = userEvent.setup()
    buka('/admin/penginapan')
    await user.click(await screen.findByRole('link', { name: 'Villa Karang Hijau' }))
    expect(await screen.findByRole('heading', { name: 'Villa Karang Hijau' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/penginapan/30')
  })

  it('kartu dashboard menaut ke daftar per status', async () => {
    buka('/admin')
    const kartu = await screen.findByTestId('jumlah-pending')
    expect(kartu).toHaveAttribute('href', '/admin/penginapan?status=pending')
    expect(within(await screen.findByRole('link', { name: /Homestay Pondok Bambu/ })).getByText('Batu Karas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Homestay Pondok Bambu/ })).toHaveAttribute('href', '/admin/penginapan/31')
  })
})

describe('Tambah penginapan', () => {
  it('tombol + Tambah penginapan di daftar menuju form baru', async () => {
    buka('/admin/penginapan')
    await screen.findByText('Homestay Pondok Bambu')
    expect(screen.getByRole('link', { name: 'Tambah penginapan' })).toHaveAttribute('href', '/admin/penginapan/baru')
  })
})

describe('Tinjau penginapan admin', () => {
  const tombol = (nama: string) => screen.queryByRole('button', { name: nama })
  const tunggu = async (id: number, nama: string) => {
    buka(`/admin/penginapan/${id}`)
    await screen.findByRole('heading', { name: nama })
  }
  const aksi = () => panggilan.filter((p) => p.method === 'POST')
  // Tolak dan Hapus ada di menu ⋮ (maks. 2 tombol aksi).
  const itemMenu = async (user: ReturnType<typeof userEvent.setup>, nama: string) => {
    await user.click(screen.getByRole('button', { name: 'Aksi lain' }))
    return screen.getByRole('menuitem', { name: nama })
  }
  const adaItemMenu = async (nama: string) => {
    await userEvent.setup().click(screen.getByRole('button', { name: 'Aksi lain' }))
    return screen.queryByRole('menuitem', { name: nama }) !== null
  }

  it('pending: Publikasikan + Tolak', async () => {
    await tunggu(31, 'Homestay Pondok Bambu')
    expect(tombol('Publikasikan')).toBeEnabled()
    expect(await adaItemMenu('Tolak')).toBe(true)
    expect(tombol('Tarik ke draft')).not.toBeInTheDocument()
    expect(tombol('Pindah ke draft')).not.toBeInTheDocument()
  })

  it('published: hanya Tarik ke draft', async () => {
    await tunggu(26, 'Hotel Pasir Putih')
    expect(tombol('Tarik ke draft')).toBeInTheDocument()
    expect(tombol('Publikasikan')).not.toBeInTheDocument()
    expect(await adaItemMenu('Tolak')).toBe(false)
  })

  it('draft: hanya Publikasikan', async () => {
    await tunggu(20, 'Hotel Pasir Putih')
    expect(tombol('Publikasikan')).toBeInTheDocument()
    expect(await adaItemMenu('Tolak')).toBe(false)
    expect(tombol('Tarik ke draft')).not.toBeInTheDocument()
  })

  it('rejected: hanya Pindah ke draft + alasan tampil', async () => {
    await tunggu(17, 'Homestay Pondok Bambu')
    expect(tombol('Pindah ke draft')).toBeInTheDocument()
    expect(tombol('Publikasikan')).not.toBeInTheDocument()
    expect(screen.getByText('Foto buram')).toBeInTheDocument()
  })

  it('unggah foto → detail dimuat ulang: "Belum lengkap" hilang dan Publikasikan aktif', async () => {
    let terunggah = false
    jawab = (p) => {
      if (p.method === 'POST' && p.url.pathname.endsWith('/admin/accommodations/30/photos')) {
        terunggah = true
        return { status: 201, body: { data: [{ key: 'k1', url: 'https://example.test/k1.jpg' }] } }
      }
      if (terunggah && p.method === 'GET' && p.url.pathname.endsWith('/admin/accommodations/30')) return { body: { data: { ...detailTidakLengkapKontrak, missing: [] } } }
      return undefined
    }
    URL.createObjectURL = () => 'blob:tes'
    URL.revokeObjectURL = () => {}
    const user = userEvent.setup()
    await tunggu(30, 'Villa Karang Hijau')
    expect(tombol('Publikasikan')).toBeDisabled()
    const bagianFoto = screen.getByRole('region', { name: 'Foto penginapan' })
    await user.upload(within(bagianFoto).getByLabelText('Tambah foto'), new File(['x'], 'a.jpg', { type: 'image/jpeg' }))
    await waitFor(() => expect(tombol('Publikasikan')).toBeEnabled())
    expect(screen.queryByText('Belum lengkap:')).not.toBeInTheDocument()
  })

  it('belum lengkap: Publikasikan nonaktif + daftar kurang', async () => {
    await tunggu(30, 'Villa Karang Hijau')
    expect(tombol('Publikasikan')).toBeDisabled()
    expect(screen.getByText('Belum lengkap:')).toBeInTheDocument()
    expect(screen.getByText('Tautan Google Maps')).toBeInTheDocument()
  })

  it('Ubah menuju form ubah; Hapus ada di menu ⋮ bukan tombol', async () => {
    await tunggu(26, 'Hotel Pasir Putih')
    expect(screen.getByRole('link', { name: 'Ubah' })).toHaveAttribute('href', '/admin/penginapan/26/ubah')
    expect(tombol('Hapus')).not.toBeInTheDocument()
    expect(await adaItemMenu('Hapus')).toBe(true)
  })

  it('Hapus: Batal menutup dialog; konfirmasi kembali ke daftar', async () => {
    const u = userEvent.setup()
    await tunggu(26, 'Hotel Pasir Putih')
    await u.click(await itemMenu(u, 'Hapus'))
    const dialog = screen.getByRole('dialog', { name: 'Hapus penginapan?' })
    await u.click(within(dialog).getByRole('button', { name: 'Batal' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await u.click(await itemMenu(u, 'Hapus'))
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    expect(await screen.findByRole('heading', { name: 'Penginapan' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/penginapan')
  })

  it('Tolak: Batal menutup dan isi tetap; Tolak memanggil /reject dengan {reason}', async () => {
    const user = userEvent.setup()
    jawab = (p) => (p.url.pathname.endsWith('/31/reject') ? { body: { data: detailDitolakKontrak } } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(await itemMenu(user, 'Tolak'))
    const dialog = screen.getByRole('dialog', { name: 'Tolak pengajuan' })
    await user.type(within(dialog).getByLabelText(/Alasan penolakan/), 'Foto buram')
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(await itemMenu(user, 'Tolak'))
    const lagi = screen.getByRole('dialog', { name: 'Tolak pengajuan' })
    expect(within(lagi).getByLabelText(/Alasan penolakan/)).toHaveValue('Foto buram')
    await user.click(within(lagi).getByRole('button', { name: 'Tolak' }))
    expect(await screen.findByText('Ditolak', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Foto buram')).toBeInTheDocument()
    expect(tombol('Pindah ke draft')).toBeInTheDocument()
    expect(aksi()).toHaveLength(1)
    expect(aksi()[0].url.pathname).toBe('/api/admin/accommodations/31/reject')
    expect(aksi()[0].body).toEqual({ reason: 'Foto buram' })
  })

  it('Tolak tanpa alasan mengirim reason null', async () => {
    const user = userEvent.setup()
    jawab = (p) => (p.url.pathname.endsWith('/reject') ? { body: { data: { ...detailDitolakKontrak, rejection_reason: null } } } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(await itemMenu(user, 'Tolak'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tolak' }))
    await screen.findByText('Ditolak', { selector: 'span' })
    expect(aksi()[0].body).toEqual({ reason: null })
  })

  it('Tolak 422 menampilkan pesan dekat isian', async () => {
    const user = userEvent.setup()
    jawab = (p) => (p.url.pathname.endsWith('/reject') ? { status: 422, body: galatAlasanKontrak } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(await itemMenu(user, 'Tolak'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tolak' }))
    expect(await screen.findByText('Alasan maksimal 500 karakter.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('Publikasikan memanggil /publish dan status jadi Terbit', async () => {
    const user = userEvent.setup()
    jawab = (p) => (p.url.pathname.endsWith('/31/publish') ? { body: { data: detailTerbitBaruKontrak } } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(tombol('Publikasikan')!)
    expect(await screen.findByText('Terbit', { selector: 'span' })).toBeInTheDocument()
    expect(tombol('Tarik ke draft')).toBeInTheDocument()
    expect(aksi().map((a) => `${a.method} ${a.url.pathname}`)).toEqual(['POST /api/admin/accommodations/31/publish'])
  })

  it('Publikasikan diklik dua kali cepat → hanya 1 permintaan', async () => {
    jawab = (p) => (p.url.pathname.endsWith('/31/publish') ? { body: { data: detailTerbitBaruKontrak } } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    const t = tombol('Publikasikan')!
    fireEvent.click(t)
    fireEvent.click(t)
    expect(await screen.findByText('Terbit', { selector: 'span' })).toBeInTheDocument()
    expect(aksi()).toHaveLength(1)
  })

  it('Publikasikan 409 menampilkan pesan dekat tombol', async () => {
    const user = userEvent.setup()
    jawab = (p) => (p.url.pathname.endsWith('/publish') ? { status: 409, body: galatKonflikKontrak } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(tombol('Publikasikan')!)
    expect(await screen.findByRole('alert')).toHaveTextContent('Status penginapan sudah berubah. Muat ulang halaman.')
    expect(tombol('Publikasikan')).toBeEnabled()
  })

  it('Publikasikan 422 menampilkan pesan Belum lengkap dari API', async () => {
    const user = userEvent.setup()
    jawab = (p) => (p.url.pathname.endsWith('/publish') ? { status: 422, body: galatPublishKontrak } : undefined)
    await tunggu(31, 'Homestay Pondok Bambu')
    await user.click(tombol('Publikasikan')!)
    expect(await screen.findByRole('alert')).toHaveTextContent('Belum lengkap: Tautan Google Maps')
  })

  it('Tarik ke draft meminta konfirmasi lalu memanggil /draft; 500 tampil di dialog', async () => {
    const user = userEvent.setup()
    let gagal = true
    jawab = (p) => {
      if (!p.url.pathname.endsWith('/26/draft')) return undefined
      if (gagal) {
        gagal = false
        return { status: 500, body: galatFotoKontrak }
      }
      return { body: { data: detailDraftKontrak } }
    }
    await tunggu(26, 'Hotel Pasir Putih')
    await user.click(tombol('Tarik ke draft')!)
    const dialog = screen.getByRole('dialog', { name: 'Tarik ke draft?' })
    await user.click(within(dialog).getByRole('button', { name: 'Tarik ke draft' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Foto gagal dipindahkan, coba lagi.')
    await user.click(within(dialog).getByRole('button', { name: 'Tarik ke draft' }))
    expect(await screen.findByText('Draft', { selector: 'span' })).toBeInTheDocument()
    expect(tombol('Publikasikan')).toBeInTheDocument()
  })

  it('id tak ada (404): pesan tidak ditemukan + Kembali', async () => {
    buka('/admin/penginapan/999')
    expect(await screen.findByText('Penginapan tidak ditemukan.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Kembali ke daftar/ })).toBeInTheDocument()
  })
})
