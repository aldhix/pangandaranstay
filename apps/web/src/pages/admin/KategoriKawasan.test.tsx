import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App.tsx'

// Mock = JSON Kontrak API F10 (docs/plans/2026-12-21-F10-kategori-kawasan.md).
const kategori = {
  data: [
    { id: 4, name: 'Guest House', accommodations_count: 0 },
    { id: 1, name: 'Hotel', accommodations_count: 8 },
    { id: 3, name: 'Villa', accommodations_count: 5 },
  ],
}
const kawasan = { data: [{ id: 2, name: 'Batu Karas', accommodations_count: 7 }] }
const dipakai = { message: 'Nama sudah dipakai.', errors: { name: ['Nama sudah dipakai.'] } }
const glamping = { data: { id: 5, name: 'Glamping', accommodations_count: 0 } }
const besok = () => new Date(Date.now() + 86_400_000).toISOString()

const json = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status })
type Handler = (path: string, init?: RequestInit) => Response | Promise<Response>
let handler: Handler
let fetchMock: ReturnType<typeof vi.fn>
const panggilan = (metode: string) => fetchMock.mock.calls.filter((c) => (c[1] as RequestInit | undefined)?.method === metode)

beforeEach(() => {
  let ada = false
  handler = (path, init) => {
    if (init?.method === 'POST') {
      const { name } = JSON.parse(String(init.body)) as { name: string }
      if (name.trim().toLowerCase() === 'villa') return json(dipakai, 422)
      ada = true
      return json(glamping, 201)
    }
    if (init?.method === 'DELETE') return json(null, 204)
    if (path.includes('/admin/locations')) return json(kawasan)
    return json(ada ? { data: [...kategori.data, glamping.data] } : kategori)
  }
  fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(String(input), init)))
  vi.stubGlobal('fetch', fetchMock)
})

const buka = (path: string) => {
  localStorage.setItem('admin_token', '1|abc')
  localStorage.setItem('admin_token_expires_at', besok())
  window.history.replaceState(null, '', path)
  render(<App />)
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('Kategori & Kawasan', () => {
  it('skeleton lalu daftar kategori; hapus nonaktif bila masih dipakai', async () => {
    buka('/admin/kategori-kawasan')
    expect(await screen.findByTestId('skeleton-acuan')).toBeInTheDocument()
    const baris = (await screen.findByText('Hotel')).closest('tr')!
    expect(within(baris).getByRole('button', { name: 'Masih dipakai 8 penginapan' })).toBeDisabled()
    const kosong = screen.getByText('Guest House').closest('tr')!
    expect(within(kosong).getByRole('button', { name: 'Hapus Guest House' })).toBeEnabled()
  })

  it('tab Kawasan memanggil /admin/locations; daftar kosong → "Belum ada data"', async () => {
    const user = userEvent.setup()
    buka('/admin/kategori-kawasan')
    await screen.findByText('Hotel')
    await user.click(screen.getByRole('tab', { name: 'Kawasan' }))
    expect(await screen.findByText('Batu Karas')).toBeInTheDocument()
    expect(window.location.search).toBe('?tab=locations')
    handler = () => json({ data: [] })
    await user.click(screen.getByRole('tab', { name: 'Kategori' }))
    expect(await screen.findByText('Belum ada data.')).toBeInTheDocument()
  })

  it('cari dikirim sebagai ?search= ke API', async () => {
    const user = userEvent.setup()
    buka('/admin/kategori-kawasan')
    await screen.findByText('Hotel')
    await user.type(screen.getByLabelText('Cari kategori'), 'vil')
    await waitFor(() => expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith('/admin/categories?search=vil'))).toBe(true))
  })

  it('tambah: 422 → pesan di bawah isian, hilang saat diubah; klik ganda Simpan → 1 permintaan; nama baru tampil', async () => {
    const user = userEvent.setup()
    buka('/admin/kategori-kawasan')
    await screen.findByText('Hotel')
    await user.click(screen.getByRole('button', { name: 'Tambah' }))
    const dialog = screen.getByRole('dialog', { name: 'Tambah kategori' })
    await user.type(within(dialog).getByLabelText('Nama'), ' villa ')
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }))
    expect(await within(dialog).findByText('Nama sudah dipakai.')).toBeInTheDocument()
    await user.clear(within(dialog).getByLabelText('Nama'))
    expect(within(dialog).queryByText('Nama sudah dipakai.')).not.toBeInTheDocument()
    await user.type(within(dialog).getByLabelText('Nama'), 'Glamping')
    const simpan = within(dialog).getByRole('button', { name: 'Simpan' })
    await user.dblClick(simpan)
    expect(await screen.findByText('Glamping')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(panggilan('POST')).toHaveLength(2) // 1 untuk "villa" + 1 untuk klik ganda
  })

  it('hapus: konfirmasi → DELETE lalu daftar dimuat ulang', async () => {
    const user = userEvent.setup()
    buka('/admin/kategori-kawasan')
    const baris = (await screen.findByText('Guest House')).closest('tr')!
    await user.click(within(baris).getByRole('button', { name: 'Hapus Guest House' }))
    const dialog = screen.getByRole('dialog', { name: 'Hapus kategori?' })
    await user.click(within(dialog).getByRole('button', { name: 'Hapus' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(panggilan('DELETE').map((c) => String(c[0]))).toEqual([expect.stringMatching(/\/admin\/categories\/4$/)])
  })

  it('hapus 409 (dipakai di tab lain) → pesan di dialog dan daftar dimuat ulang', async () => {
    const user = userEvent.setup()
    buka('/admin/kategori-kawasan')
    const baris = (await screen.findByText('Guest House')).closest('tr')!
    const sebelum = fetchMock.mock.calls.length
    handler = (_path, init) => (init?.method === 'DELETE' ? json({ message: 'Masih dipakai 1 penginapan.' }, 409) : json(kategori))
    await user.click(within(baris).getByRole('button', { name: 'Hapus Guest House' }))
    const dialog = screen.getByRole('dialog', { name: 'Hapus kategori?' })
    await user.click(within(dialog).getByRole('button', { name: 'Hapus' }))
    expect(await within(dialog).findByText('Masih dipakai 1 penginapan.')).toBeInTheDocument()
    await waitFor(() => expect(fetchMock.mock.calls.length).toBe(sebelum + 2)) // DELETE + muat ulang daftar
  })
})
