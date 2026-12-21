import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { config } from '../config.ts'
import Tentang from './Tentang.tsx'

const tampil = () =>
  render(
    <MemoryRouter>
      <Tentang />
    </MemoryRouter>,
  )

const semula = config.adminWhatsApp
afterEach(() => {
  config.adminWhatsApp = semula
})

describe('Tentang', () => {
  it('menampilkan isi, judul tab, dan tombol WhatsApp admin', () => {
    config.adminWhatsApp = '6281234567890'
    tampil()
    expect(screen.getByRole('heading', { level: 1, name: 'Tentang PangandaranStay' })).toBeInTheDocument()
    expect(document.title).toBe('Tentang · PangandaranStay')
    expect(screen.getByRole('link', { name: 'Hubungi admin via WhatsApp' })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/wa\.me\/6281234567890\?/))
    expect(screen.getByRole('link', { name: 'Tentang' })).toHaveAttribute('href', '/tentang')
  })

  it('nomor admin kosong → tombol WhatsApp admin tidak tampil', () => {
    config.adminWhatsApp = ''
    tampil()
    expect(screen.queryByRole('link', { name: /hubungi admin/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tentang' })).toBeInTheDocument()
  })
})
