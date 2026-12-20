import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import Detail from './Detail.tsx'

function tampil(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/" element={<p>Katalog</p>} />
        <Route path="/penginapan/:slug" element={<Detail />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Detail', () => {
  it('menampilkan skeleton lalu data penginapan', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    expect(screen.getByTestId('skeleton-detail')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/Jl\. Kidang Pananjung/)).toBeInTheDocument()
    expect(screen.getByText(/Pantai Pangandaran · Jl/)).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Fasilitas penginapan' })).toHaveTextContent('Kolam renang')
    expect(screen.getByRole('heading', { name: 'Deluxe' })).toBeInTheDocument()
    expect(screen.getByText(/Diperbarui 20 Desember 2026/)).toBeInTheDocument()
    expect(screen.getByText(/Tarif bersifat informatif/)).toBeInTheDocument()
  })

  it('tautan WhatsApp berisi nama dan Maps buka tab baru', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    const wa = screen.getAllByRole('link', { name: 'WhatsApp' })[0]
    const href = new URL(wa.getAttribute('href') ?? '')
    expect(href.origin + href.pathname).toBe('https://wa.me/6281234567890')
    expect(href.searchParams.get('text')).toBe('Halo, saya lihat Hotel Surya Pantai di PangandaranStay. Mau tanya tarif dan ketersediaan kamar.')
    const maps = screen.getAllByRole('link', { name: 'Buka di Maps' })[0]
    expect(maps).toHaveAttribute('target', '_blank')
    expect(maps).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('menyorot tarif sesuai ?hari=', async () => {
    tampil('/penginapan/hotel-surya-pantai?hari=weekend')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    const disorot = document.querySelectorAll('[aria-current="true"]')
    expect(disorot).toHaveLength(3) // satu per tipe kamar
    disorot.forEach((el) => expect(el).toHaveTextContent('Weekend'))
  })

  it('tanpa ?hari= tidak ada tarif disorot', async () => {
    tampil('/penginapan/hotel-surya-pantai')
    await screen.findByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })
    expect(document.querySelectorAll('[aria-current="true"]')).toHaveLength(0)
  })

  it('kamar tanpa foto tidak menampilkan gambar rusak', async () => {
    tampil('/penginapan/villa-karang-hawu')
    await screen.findByRole('heading', { name: 'Villa Karang Hawu', level: 1 })
    expect(screen.queryByAltText('Kamar Villa 2 kamar')).not.toBeInTheDocument()
    expect(screen.getByText('Maks. 8 tamu')).toBeInTheDocument()
  })

  it('slug tidak ada → tidak ditemukan + Kembali ke katalog', async () => {
    tampil('/penginapan/tidak-ada')
    expect(await screen.findByRole('heading', { name: 'Penginapan tidak ditemukan' })).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /Kembali ke katalog/ })[1])
    await waitFor(() => expect(screen.getByText('Katalog')).toBeInTheDocument())
  })
})
