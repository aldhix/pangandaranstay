import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Galeri } from './Galeri.tsx'

const foto = ['/a.jpg', '/b.jpg', '/c.jpg']

describe('Galeri', () => {
  it('menampilkan penanda posisi 1/n', () => {
    render(<Galeri images={foto} nama="Hotel X" />)
    expect(screen.getByTestId('penanda')).toHaveTextContent('1/3')
  })

  it('ketuk foto → layar penuh, Escape menutup', async () => {
    render(<Galeri images={foto} nama="Hotel X" />)
    await userEvent.click(screen.getByRole('button', { name: 'Lihat foto 2 layar penuh' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog.querySelector('img')).toHaveAttribute('src', '/b.jpg')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('tombol Tutup menutup layar penuh', async () => {
    render(<Galeri images={foto} nama="Hotel X" />)
    await userEvent.click(screen.getByRole('button', { name: 'Lihat foto 1 layar penuh' }))
    await userEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('tanpa foto → placeholder, tanpa gambar', () => {
    render(<Galeri images={[]} nama="Hotel X" />)
    expect(screen.getByTestId('gambar-kosong')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
