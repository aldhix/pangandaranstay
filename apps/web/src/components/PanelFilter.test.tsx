import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pilihanKontrak as opsiFilterMock } from '../test-kontrak.ts'
import { bacaFilter } from '../hooks/useFilterUrl.ts'
import type { DrafFilter, FilterKatalog } from '../types/api.ts'
import { KartuPenginapan } from './KartuPenginapan.tsx'
import { PanelFilter } from './PanelFilter.tsx'

const awal = bacaFilter('')

function Wadah({ hitung, terapkan = () => {} }: { hitung: (f: FilterKatalog, s: AbortSignal) => Promise<number>; terapkan?: (d: DrafFilter) => void }) {
  const [buka, setBuka] = useState(false)
  return (
    <>
      <button onClick={() => setBuka(true)}>Buka</button>
      <PanelFilter buka={buka} onTutup={() => setBuka(false)} opsi={opsiFilterMock} filter={awal} hitung={hitung} onTerapkan={terapkan} />
    </>
  )
}

afterEach(() => vi.useRealTimers())

describe('PanelFilter', () => {
  it('opsi gagal dimuat -> pesan + "Coba lagi" memanggil muat ulang', async () => {
    const user = userEvent.setup()
    const cobaLagi = vi.fn()
    render(<PanelFilter buka onTutup={() => {}} opsi={null} opsiGagal onCobaLagi={cobaLagi} filter={awal} hitung={async () => 0} onTerapkan={() => {}} />)
    expect(screen.getByText('Opsi filter gagal dimuat.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(cobaLagi).toHaveBeenCalledOnce()
  })

  it('terbuka sebagai dialog dengan fokus di tombol tutup, Esc menutup dan fokus kembali', async () => {
    const user = userEvent.setup()
    render(<Wadah hitung={async () => 5} />)
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    const dlg = screen.getByRole('dialog', { name: 'Filter' })
    expect(dlg).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Tutup filter' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buka' })).toHaveFocus()
  })

  it('klik di luar panel menutup', async () => {
    const user = userEvent.setup()
    const { container } = render(<Wadah hitung={async () => 5} />)
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    await user.click(container.ownerDocument.querySelector('div.bg-fg\\/40') as HTMLElement)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opsi datang dari data opsi: lima isian, pilih, jumlah hasil, Reset', async () => {
    const user = userEvent.setup()
    const hitung = vi.fn(async (f: FilterKatalog) => 10 - f.fasilitas.length - (f.hari ? 1 : 0))
    const terapkan = vi.fn()
    render(<Wadah hitung={hitung} terapkan={terapkan} />)
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    const dlg = screen.getByRole('dialog')
    expect(await within(dlg).findByRole('button', { name: 'Tampilkan 10 penginapan' })).toBeInTheDocument()
    await user.click(within(dlg).getByRole('radio', { name: 'Weekend' }))
    await user.click(within(dlg).getByRole('button', { name: 'Wi-Fi' }))
    await user.click(within(dlg).getByRole('button', { name: '< 300rb' }))
    await user.click(within(dlg).getByRole('button', { name: 'Tambah tamu' }))
    expect(within(dlg).getByLabelText('Jumlah tamu')).toHaveTextContent('1')
    expect(await within(dlg).findByRole('button', { name: 'Tampilkan 8 penginapan' })).toBeInTheDocument()
    await user.click(within(dlg).getByRole('button', { name: 'Tampilkan 8 penginapan' }))
    expect(terapkan).toHaveBeenCalledWith({ hari: 'weekend', harga: 'lt300', tamu: '1', fasilitas: ['wifi'] })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Reset mengosongkan pilihan panel; draf tetap ada setelah panel ditutup', async () => {
    const user = userEvent.setup()
    render(<Wadah hitung={async () => 3} />)
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    await user.click(screen.getByRole('button', { name: 'AC' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    expect(screen.getByRole('button', { name: 'AC' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByRole('button', { name: 'AC' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('radio', { name: 'Semua' })).toBeChecked()
    expect(screen.getByLabelText('Jumlah tamu')).toHaveTextContent('Semua')
  })

  it('tamu dibatasi 1–20 (kosong = semua)', async () => {
    const user = userEvent.setup()
    render(<Wadah hitung={async () => 3} />)
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    expect(screen.getByRole('button', { name: 'Kurangi tamu' })).toBeDisabled()
    for (let i = 0; i < 25; i++) await user.click(screen.getByRole('button', { name: 'Tambah tamu' }))
    expect(screen.getByLabelText('Jumlah tamu')).toHaveTextContent('20')
    expect(screen.getByRole('button', { name: 'Tambah tamu' })).toBeDisabled()
  })

  it('angka "Tampilkan N" hanya dari balasan terakhir', async () => {
    const user = userEvent.setup()
    const tunda: Record<string, (n: number) => void> = {}
    const hitung = (f: FilterKatalog) => new Promise<number>((res) => (tunda[f.fasilitas.join(',')] = res))
    render(<Wadah hitung={hitung} />)
    await user.click(screen.getByRole('button', { name: 'Buka' }))
    await user.click(screen.getByRole('button', { name: 'Wi-Fi' }))
    await user.click(screen.getByRole('button', { name: 'AC' }))
    tunda['wifi,ac'](2)
    expect(await screen.findByRole('button', { name: 'Tampilkan 2 penginapan' })).toBeInTheDocument()
    tunda['wifi'](9) // balasan lama
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tampilkan 2 penginapan' })).toBeInTheDocument())
  })
})

describe('bacaFilter F02', () => {
  it('membaca hari, harga, tamu, fasilitas; nilai tak valid diabaikan', () => {
    const f = bacaFilter('?hari=weekend&harga=lt300&tamu=4&fasilitas=wifi,ac')
    expect(f).toMatchObject({ hari: 'weekend', harga: 'lt300', tamu: '4', fasilitas: ['wifi', 'ac'] })
    const x = bacaFilter('?hari=acak&harga=A%20B&tamu=0&fasilitas=,Wifi!,wifi,wifi')
    expect(x).toMatchObject({ hari: '', harga: '', tamu: '', fasilitas: ['wifi'] })
    expect(bacaFilter('?tamu=21').tamu).toBe('')
  })
})

describe('KartuPenginapan F02', () => {
  const item = { id: 1, slug: 'a', name: 'A', category: { id: 1, name: 'Hotel' }, location: { id: 1, name: 'X' }, image: null, price_from: 350000, day_type: null, updated_at: '' }
  it('label hari bila jenis hari dipilih, "mulai" bila tidak', () => {
    const { rerender } = render(<KartuPenginapan item={{ ...item, day_type: { key: 'weekend', label: 'Weekend' } }} />, { wrapper: MemoryRouter })
    expect(screen.getByText('Weekend')).toBeInTheDocument()
    expect(screen.queryByText('mulai')).not.toBeInTheDocument()
    rerender(<KartuPenginapan item={item} />)
    expect(screen.getByText('mulai')).toBeInTheDocument()
  })
})

describe('KartuPenginapan F03 tautan', () => {
  const item = { id: 1, slug: 'hotel-a', name: 'A', category: { id: 1, name: 'Hotel' }, location: { id: 1, name: 'X' }, image: null, price_from: 350000, day_type: null, updated_at: '' }
  it('menuju detail; membawa ?hari= bila filter jenis hari aktif', () => {
    const { rerender } = render(<KartuPenginapan item={item} />, { wrapper: MemoryRouter })
    expect(screen.getByRole('link')).toHaveAttribute('href', '/penginapan/hotel-a')
    rerender(<KartuPenginapan item={{ ...item, day_type: { key: 'weekend', label: 'Weekend' } }} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/penginapan/hotel-a?hari=weekend')
  })
})
