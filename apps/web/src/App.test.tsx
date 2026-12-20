import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App.tsx'

afterEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  window.history.replaceState(null, '', '/')
})

describe('Beranda', () => {
  it('menampilkan card dari data tiruan dan jumlah hasil', async () => {
    render(<App />)
    expect(await screen.findByText('Hotel Surya Pantai')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(12)
    expect(screen.getByText('24 penginapan')).toBeInTheDocument()
    expect(screen.getAllByText('mulai').length).toBeGreaterThan(0)
  })

  it('tombol Gelap memasang tema gelap dan diingat', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ganti tema' }))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Gelap' }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('tema')).toBe('gelap')
  })

  it('chip kategori menyimpan pilihan di URL dan memfilter', async () => {
    render(<App />)
    await screen.findByText('Hotel Surya Pantai')
    await userEvent.click(await screen.findByRole('button', { name: 'Villa' }))
    expect(window.location.search).toBe('?kategori=2')
    expect(await screen.findByText('5 penginapan')).toBeInTheDocument()
  })
})
