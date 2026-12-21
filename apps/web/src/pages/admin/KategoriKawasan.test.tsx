import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../../App.tsx'

// 4a: render dengan data tiruan (src/api/kategoriKawasan.ts). Di 4c mock diganti JSON Kontrak API.
const besok = () => new Date(Date.now() + 86_400_000).toISOString()

const buka = (path: string) => {
  localStorage.setItem('admin_token', '1|abc')
  localStorage.setItem('admin_token_expires_at', besok())
  window.history.replaceState(null, '', path)
  render(<App />)
}

afterEach(() => {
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

  it('tab Kawasan menampilkan kawasan', async () => {
    const user = userEvent.setup()
    buka('/admin/kategori-kawasan')
    await screen.findByText('Hotel')
    await user.click(screen.getByRole('tab', { name: 'Kawasan' }))
    expect(await screen.findByText('Batu Karas')).toBeInTheDocument()
    expect(window.location.search).toBe('?tab=locations')
  })

  it('tambah: nama kembar → pesan di bawah isian, hilang saat diubah; nama baru tampil', async () => {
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
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }))
    expect(await screen.findByText('Glamping')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
