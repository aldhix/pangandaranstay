import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

describe('Halaman awal', () => {
  it('menampilkan "API terhubung" bila health ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'ok' }), { status: 200 })))
    render(<App />)
    expect(await screen.findByText('API terhubung')).toBeInTheDocument()
  })

  it('menampilkan "API tidak terhubung" bila gagal', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })))
    render(<App />)
    expect(await screen.findByText('API tidak terhubung')).toBeInTheDocument()
  })

  it('tombol Gelap memasang tema gelap dan diingat', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'ok' }))))
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Tema gelap' }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('tema')).toBe('gelap')
  })
})
