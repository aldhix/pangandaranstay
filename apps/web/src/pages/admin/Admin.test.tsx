import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../../App.tsx'
import { MOCK_EMAIL, MOCK_PASSWORD } from '../../mocks/admin.ts'

// Test render langkah 4a (data tiruan). Diganti test kontrak di 4c.
afterEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

const buka = (path: string) => {
  window.history.replaceState(null, '', path)
  render(<App />)
}

describe('Admin (data tiruan)', () => {
  it('belum login → /admin diarahkan ke halaman login', async () => {
    buka('/admin')
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/login')
  })

  it('login salah → pesan error, hilang saat isian diubah', async () => {
    const user = userEvent.setup()
    buka('/admin/login')
    await user.type(await screen.findByLabelText('Email'), MOCK_EMAIL)
    await user.type(screen.getByLabelText('Password'), 'salah')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email atau password salah.')
    await user.type(screen.getByLabelText('Password'), 'x')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('login benar → dashboard tampil dengan jumlah per status, lalu logout', async () => {
    const user = userEvent.setup()
    buka('/admin/login')
    await user.type(await screen.findByLabelText('Email'), MOCK_EMAIL)
    await user.type(screen.getByLabelText('Password'), MOCK_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Masuk' }))
    expect(await screen.findByTestId('skeleton-dashboard')).toBeInTheDocument()
    expect(await screen.findByTestId('jumlah-pending', {}, { timeout: 3000 })).toHaveTextContent('3')
    expect(screen.getByText('Homestay Pondok Bambu')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Menu akun' }))
    await user.click(screen.getByRole('menuitem', { name: 'Logout' }))
    expect(await screen.findByRole('heading', { name: 'Masuk Admin' })).toBeInTheDocument()
    expect(localStorage.getItem('admin_token')).toBeNull()
  })
})
