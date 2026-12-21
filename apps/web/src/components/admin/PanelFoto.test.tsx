// Mock fetch = salinan contoh JSON Kontrak API F12 (docs/plans/2026-12-21-F12-foto-penginapan.md).
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FotoAdmin, TipeKamarAdmin } from '../../types/api.ts'
import { PanelFoto } from './PanelFoto.tsx'

beforeAll(() => {
  URL.createObjectURL = () => 'blob:tes'
  URL.revokeObjectURL = () => {}
})

const f = (key: string): FotoAdmin => ({ key, url: `https://example.test/${key}.jpg` })
const [a, b, c] = [f('k1'), f('k2'), f('k3')]
const kamar: TipeKamarAdmin[] = [
  { id: 7, name: 'Kamar Deluxe', capacity: 2, facilities: [], images: [], photos: [f('k9')], prices: { weekday: 1, weekend: 1, holiday: 1 } },
]
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const galat404 = { message: 'Data tidak ditemukan.' }
const galatTerakhir = { message: 'Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.', errors: { photo: ['Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.'] } }
const galatFormat = { message: 'Format harus JPG, PNG, atau WebP.', errors: { photo: ['Format harus JPG, PNG, atau WebP.'] } }

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

const pasang = (foto = [a, b, c], onBerubah?: () => void) => render(<PanelFoto idPenginapan={26} fotoPenginapan={foto} kamar={kamar} onSesiHabis={() => {}} onBerubah={onBerubah} />)
const bagian = (nama: string) => screen.getByRole('region', { name: nama })
const panggilan = (i = 0) => {
  const [url, init] = fetchMock.mock.calls[i] as [string, RequestInit]
  return { url, init }
}

describe('PanelFoto', () => {
  it('bagian penginapan dan satu per tipe kamar; foto pertama berlabel Utama', () => {
    pasang()
    expect(bagian('Foto penginapan')).toBeInTheDocument()
    expect(bagian('Kamar Deluxe')).toBeInTheDocument()
    expect(within(bagian('Foto penginapan')).getAllByText('Utama')).toHaveLength(1)
  })

  it('tombol ← nonaktif di foto pertama, → nonaktif di foto terakhir, Jadikan utama tidak ada di foto utama', () => {
    pasang()
    const s = within(bagian('Foto penginapan'))
    expect(s.getByRole('button', { name: 'Geser foto 1 ke kiri' })).toBeDisabled()
    expect(s.getByRole('button', { name: 'Geser foto 3 ke kanan' })).toBeDisabled()
    expect(s.getByRole('button', { name: 'Geser foto 2 ke kiri' })).toBeEnabled()
    expect(s.queryByRole('button', { name: 'Jadikan foto 1 utama' })).not.toBeInTheDocument()
    expect(s.getByRole('button', { name: 'Jadikan foto 2 utama' })).toBeInTheDocument()
  })

  it('Jadikan utama: PUT photos/order dengan semua key; tampilan memakai daftar dari server', async () => {
    fetchMock.mockResolvedValue(json({ data: [c, a, b] }))
    pasang()
    const s = within(bagian('Foto penginapan'))
    await userEvent.click(s.getByRole('button', { name: 'Jadikan foto 3 utama' }))
    await waitFor(() => expect(s.getAllByRole('img')[0]).toHaveAttribute('src', c.url))
    const { url, init } = panggilan()
    expect(url).toMatch(/\/admin\/accommodations\/26\/photos\/order$/)
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ keys: [c.key, a.key, b.key] })
  })

  it('foto kamar memakai path rooms/{roomId}', async () => {
    fetchMock.mockResolvedValue(json({ data: [] }, 200))
    pasang()
    await userEvent.click(within(bagian('Kamar Deluxe')).getByRole('button', { name: 'Hapus foto 1' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const { url, init } = panggilan()
    expect(url).toMatch(/\/admin\/accommodations\/26\/rooms\/7\/photos\/k9$/)
    expect(init.method).toBe('DELETE')
    await waitFor(() => expect(within(bagian('Kamar Deluxe')).getByText('Belum ada foto.')).toBeInTheDocument())
  })

  it('unggah beberapa: multipart field photo; file salah format di klien → pesan di foto itu saja, tanpa permintaan', async () => {
    fetchMock.mockResolvedValue(json({ data: [a, b, c, f('k4')] }, 201))
    pasang()
    const s = within(bagian('Foto penginapan'))
    const input = bagian('Foto penginapan').querySelector('input[type=file]') as HTMLInputElement
    const pdf = new File(['x'], 'dok.pdf', { type: 'application/pdf' })
    const besar = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'besar.jpg', { type: 'image/jpeg' })
    const bagus = new File(['x'], 'bagus.jpg', { type: 'image/jpeg' })
    await userEvent.upload(input, [pdf, besar, bagus], { applyAccept: false })
    expect(await s.findByText('Format harus JPG, PNG, atau WebP.')).toBeInTheDocument()
    expect(s.getByText('Ukuran maksimal 5 MB.')).toBeInTheDocument()
    await waitFor(() => expect(s.getAllByRole('img').filter((i) => i.getAttribute('alt')?.startsWith('Foto penginapan'))).toHaveLength(4))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const { url, init } = panggilan()
    expect(url).toMatch(/\/admin\/accommodations\/26\/photos$/)
    expect(init.method).toBe('POST')
    expect((init.body as FormData).get('photo')).toBeInstanceOf(File)
    expect(within(bagian('Kamar Deluxe')).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('unggah ditolak server 422 → pesan dari server di foto itu; daftar tetap', async () => {
    fetchMock.mockResolvedValue(json(galatFormat, 422))
    pasang()
    const input = bagian('Foto penginapan').querySelector('input[type=file]') as HTMLInputElement
    await userEvent.upload(input, new File(['%PDF'], 'palsu.jpg', { type: 'image/jpeg' }))
    expect(await within(bagian('Foto penginapan')).findByText('Format harus JPG, PNG, atau WebP.')).toBeInTheDocument()
    expect(within(bagian('Foto penginapan')).getAllByRole('img', { name: /^Foto penginapan/ })).toHaveLength(3)
  })

  it('klik ganda → hanya 1 permintaan (geser dan hapus); onBerubah dipanggil setelah sukses', async () => {
    let selesai: (r: Response) => void = () => {}
    fetchMock.mockImplementation(() => new Promise<Response>((r) => (selesai = r)))
    const onBerubah = vi.fn()
    pasang([a, b, c], onBerubah)
    const s = within(bagian('Foto penginapan'))
    const kanan = s.getByRole('button', { name: 'Geser foto 1 ke kanan' })
    kanan.click()
    kanan.click()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    selesai(json({ data: [b, a, c] }))
    await waitFor(() => expect(onBerubah).toHaveBeenCalledTimes(1))
    await userEvent.click(s.getByRole('button', { name: 'Hapus foto 2' }))
    const hapusBtn = within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' })
    hapusBtn.click()
    hapusBtn.click()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    selesai(json({ data: [b, c] }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onBerubah).toHaveBeenCalledTimes(2)
  })

  it('Hapus membuka dialog konfirmasi; Batal menutup tanpa permintaan', async () => {
    pasang()
    const s = within(bagian('Foto penginapan'))
    await userEvent.click(s.getByRole('button', { name: 'Hapus foto 2' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Hapus foto?')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Batal' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(s.getAllByRole('img')).toHaveLength(3)
  })

  it('hapus foto terakhir saat terbit → 422: pesan server di dialog; foto tetap', async () => {
    fetchMock.mockResolvedValue(json(galatTerakhir, 422))
    pasang([a])
    const s = within(bagian('Foto penginapan'))
    await userEvent.click(s.getByRole('button', { name: 'Hapus foto 1' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.')
    expect(s.getAllByRole('img')).toHaveLength(1)
  })

  it('hapus 404 → pesan umum, bukan pesan server', async () => {
    fetchMock.mockResolvedValue(json(galat404, 404))
    pasang()
    await userEvent.click(within(bagian('Foto penginapan')).getByRole('button', { name: 'Hapus foto 2' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal menghapus. Periksa koneksi lalu coba lagi.')
  })

  it('hapus foto utama → foto berikutnya jadi utama (daftar dari server)', async () => {
    fetchMock.mockResolvedValue(json({ data: [b] }))
    pasang([a, b])
    const s = within(bagian('Foto penginapan'))
    await userEvent.click(s.getByRole('button', { name: 'Hapus foto 1' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(s.getAllByRole('img')[0]).toHaveAttribute('src', b.url)
    expect(panggilan().url).toMatch(/\/photos\/k1$/)
  })
})
