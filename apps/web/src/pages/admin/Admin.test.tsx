import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.tsx'

// Mock = JSON Kontrak API F07 (docs/plans/2026-12-21-F07-login-dashboard.md).
const dashboard = {
  data: {
    counts: [
      { status: 'pending', label: 'Menunggu tinjauan', total: 3 },
      { status: 'published', label: 'Terbit', total: 24 },
      { status: 'draft', label: 'Draft', total: 2 },
      { status: 'rejected', label: 'Ditolak', total: 1 },
    ],
    recent: [{ id: 31, name: 'Homestay Pondok Bambu', location: 'Batu Karas', submitted_at: '2026-12-21T02:15:00Z' }],
  },
}
const salah = { message: 'Email atau password salah.', errors: { email: ['Email atau password salah.'] } }
const besok = () => new Date(Date.now() + 86_400_000).toISOString()

const json = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status })
type Handler = (path: string, init?: RequestInit) => Response | Promise<Response>
let handler: Handler
let fetchMock: ReturnType<typeof vi.fn>

const panggilan = (akhir: string) => fetchMock.mock.calls.filter((c) => String(c[0]).endsWith(akhir))

beforeEach(() => {
  handler = (path, init) => {
    if (path.endsWith('/admin/login')) {
      const { password } = JSON.parse(String(init?.body)) as { password: string }
      return password === 'rahasia123' ? json({ token: '1|abc', expires_at: besok() }) : json(salah, 422)
    }
    if (path.endsWith('/admin/logout')) return json(null, 204)
    return json(dashboard)
  }
  fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(String(input), init)))
  vi.stubGlobal('fetch', fetchMock)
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

const masuk = () => {
  localStorage.setItem('admin_token', '1|abc')
  localStorage.setItem('admin_token_expires_at', besok())
}

const isiLogin = async (user: ReturnType<typeof userEvent.setup>, password: string) => {
  await user.type(await screen.findByLabelText('Email'), 'admin@contoh.id')
  await user.type(screen.getByLabelText('Password'), password)
}

describe('Admin', () => {
  it('belum login → /admin diarahkan ke halaman login', async () => {
    buka('/admin')
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/login')
  })

  it('token kedaluwarsa → diarahkan ke login dan token dihapus', async () => {
    localStorage.setItem('admin_token', '1|abc')
    localStorage.setItem('admin_token_expires_at', new Date(Date.now() - 1000).toISOString())
    buka('/admin')
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    expect(localStorage.getItem('admin_token')).toBeNull()
  })

  it('login salah → pesan dari API, hilang saat isian diubah', async () => {
    const user = userEvent.setup()
    buka('/admin/login')
    await isiLogin(user, 'salah')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email atau password salah.')
    await user.type(screen.getByLabelText('Password'), 'x')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('isian kosong → pesan tanpa memanggil API', async () => {
    const user = userEvent.setup()
    buka('/admin/login')
    await user.click(await screen.findByRole('button', { name: 'Masuk' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Isi email dan password.')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('klik Masuk dua kali cepat → satu permintaan, tombol nonaktif', async () => {
    let lepas: (r: Response) => void = () => {}
    handler = (path) => (path.endsWith('/admin/login') ? new Promise((r) => (lepas = r)) : json(dashboard))
    const user = userEvent.setup()
    buka('/admin/login')
    await isiLogin(user, 'rahasia123')
    const tombol = screen.getByRole('button', { name: 'Masuk' })
    await user.click(tombol)
    await user.click(tombol)
    expect(tombol).toBeDisabled()
    expect(panggilan('/admin/login')).toHaveLength(1)
    lepas(json({ token: '1|abc', expires_at: besok() }))
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('login benar → dashboard dengan jumlah per status, lalu logout mencabut token', async () => {
    const user = userEvent.setup()
    buka('/admin/login')
    await isiLogin(user, 'rahasia123')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByTestId('jumlah-pending')).toHaveTextContent('Menunggu tinjauan3')
    expect(screen.getByTestId('jumlah-published')).toHaveTextContent('24')
    expect(screen.getByText('Homestay Pondok Bambu')).toBeInTheDocument()
    expect(panggilan('/admin/dashboard')[0][1].headers).toMatchObject({ Authorization: 'Bearer 1|abc' })

    await user.click(screen.getByRole('button', { name: 'Menu akun' }))
    await user.click(screen.getByRole('menuitem', { name: 'Logout' }))
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    expect(panggilan('/admin/logout')[0][1].headers).toMatchObject({ Authorization: 'Bearer 1|abc' })
    expect(localStorage.getItem('admin_token')).toBeNull()
  })

  it('skeleton saat memuat, lalu "Belum ada pengajuan." bila recent kosong', async () => {
    let lepas: (r: Response) => void = () => {}
    handler = () => new Promise((r) => (lepas = r))
    masuk()
    buka('/admin')
    expect(await screen.findByTestId('skeleton-dashboard')).toBeInTheDocument()
    lepas(json({ data: { ...dashboard.data, recent: [] } }))
    expect(await screen.findByText('Belum ada pengajuan.')).toBeInTheDocument()
  })

  it('dashboard 401 → token dihapus dan kembali ke login', async () => {
    handler = () => json({ message: 'Unauthenticated.' }, 401)
    masuk()
    buka('/admin')
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    await waitFor(() => expect(localStorage.getItem('admin_token')).toBeNull())
  })

  it('server error → pesan gagal + Coba lagi memuat ulang', async () => {
    handler = () => json({ message: 'Server Error' }, 500)
    masuk()
    const user = userEvent.setup()
    buka('/admin')
    expect(await screen.findByText('Data dashboard gagal dimuat.')).toBeInTheDocument()
    handler = () => json(dashboard)
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(await screen.findByTestId('jumlah-pending')).toBeInTheDocument()
  })
})
