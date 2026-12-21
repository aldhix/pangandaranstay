import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { PanelFoto } from './PanelFoto.tsx'

beforeAll(() => {
  URL.createObjectURL = () => 'blob:tes'
  URL.revokeObjectURL = () => {}
})

const kamar = [{ id: 7, name: 'Kamar Deluxe', images: ['/k1.jpg'] }]
const pasang = (terbit = false, foto = ['/a.jpg', '/b.jpg', '/c.jpg']) => render(<PanelFoto terbit={terbit} fotoPenginapan={foto} kamar={kamar} onSesiHabis={() => {}} />)
const bagian = (nama: string) => screen.getByRole('region', { name: nama })

describe('PanelFoto', () => {
  it('bagian penginapan dan satu per tipe kamar; foto pertama berlabel Utama', () => {
    pasang()
    expect(bagian('Foto penginapan')).toBeInTheDocument()
    expect(bagian('Kamar Deluxe')).toBeInTheDocument()
    expect(within(bagian('Foto penginapan')).getAllByText('Utama')).toHaveLength(1)
  })

  it('tombol ← nonaktif di foto pertama, → nonaktif di foto terakhir, Jadikan utama tidak ada di foto utama', () => {
    pasang()
    const b = within(bagian('Foto penginapan'))
    expect(b.getByRole('button', { name: 'Geser foto 1 ke kiri' })).toBeDisabled()
    expect(b.getByRole('button', { name: 'Geser foto 3 ke kanan' })).toBeDisabled()
    expect(b.getByRole('button', { name: 'Geser foto 2 ke kiri' })).toBeEnabled()
    expect(b.queryByRole('button', { name: 'Jadikan foto 1 utama' })).not.toBeInTheDocument()
    expect(b.getByRole('button', { name: 'Jadikan foto 2 utama' })).toBeInTheDocument()
  })

  it('Jadikan utama mengubah urutan langsung setelah sukses', async () => {
    pasang()
    const b = within(bagian('Foto penginapan'))
    await userEvent.click(b.getByRole('button', { name: 'Jadikan foto 3 utama' }))
    await waitFor(() => expect(b.getAllByRole('img')[0]).toHaveAttribute('src', '/c.jpg'))
  })

  it('file salah format / terlalu besar → pesan di foto itu saja', async () => {
    pasang()
    const b = within(bagian('Foto penginapan'))
    const input = bagian('Foto penginapan').querySelector('input[type=file]') as HTMLInputElement
    const pdf = new File(['x'], 'dok.pdf', { type: 'application/pdf' })
    const besar = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'besar.jpg', { type: 'image/jpeg' })
    await userEvent.upload(input, [pdf, besar], { applyAccept: false })
    expect(await b.findByText('Format harus JPG, PNG, atau WebP.')).toBeInTheDocument()
    expect(b.getByText('Ukuran maksimal 5 MB.')).toBeInTheDocument()
    expect(within(bagian('Kamar Deluxe')).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('Hapus membuka dialog konfirmasi; Batal menutup tanpa menghapus', async () => {
    pasang()
    const b = within(bagian('Foto penginapan'))
    await userEvent.click(b.getByRole('button', { name: 'Hapus foto 2' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Hapus foto?')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Batal' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(b.getAllByRole('img')).toHaveLength(3)
  })

  it('hapus foto terakhir saat terbit → galat di dialog; foto tetap', async () => {
    pasang(true, ['/a.jpg'])
    const b = within(bagian('Foto penginapan'))
    await userEvent.click(b.getByRole('button', { name: 'Hapus foto 1' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.')
    expect(b.getAllByRole('img')).toHaveLength(1)
  })

  it('hapus foto utama (draft) → foto berikutnya jadi utama', async () => {
    pasang(false, ['/a.jpg', '/b.jpg'])
    const b = within(bagian('Foto penginapan'))
    await userEvent.click(b.getByRole('button', { name: 'Hapus foto 1' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(b.getAllByRole('img')[0]).toHaveAttribute('src', '/b.jpg')
  })
})
