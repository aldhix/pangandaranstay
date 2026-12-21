// Test UI F07 Login admin + dashboard. Mock = JSON Kontrak API (docs/plans/2026-12-21-F07-login-dashboard.md), tanpa backend.
import { expect, test, type Page } from '@playwright/test'

const dashboard = {
  data: {
    counts: [
      { status: 'pending', label: 'Menunggu tinjauan', total: 3 },
      { status: 'published', label: 'Terbit', total: 24 },
      { status: 'draft', label: 'Draft', total: 2 },
      { status: 'rejected', label: 'Ditolak', total: 1 },
    ],
    recent: [
      { id: 31, name: 'Homestay Pondok Bambu', location: 'Batu Karas', submitted_at: '2026-12-21T02:15:00Z' },
      { id: 30, name: 'Villa Senja Pangandaran', location: 'Pantai Barat', submitted_at: '2026-12-20T09:40:00Z' },
    ],
  },
}
const salah = { message: 'Email atau password salah.', errors: { email: ['Email atau password salah.'] } }
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })

async function mockApi(page: Page, isiDashboard = dashboard) {
  await page.route('http://api.test/api/admin/login', (r) => {
    const { password } = r.request().postDataJSON() as { password: string }
    const besok = new Date(Date.now() + 86_400_000).toISOString()
    return r.fulfill(password === 'rahasia123' ? json({ token: '1|abc', expires_at: besok }) : json(salah, 422))
  })
  await page.route('http://api.test/api/admin/logout', (r) => r.fulfill({ status: 204 }))
  await page.route('http://api.test/api/admin/dashboard', (r) => r.fulfill(json(isiDashboard)))
}

async function login(page: Page, password: string) {
  await page.getByLabel('Email').fill('admin@contoh.id')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Masuk' }).click()
}

test('alur utama: /admin → login → dashboard → logout', async ({ page }, info) => {
  await mockApi(page)
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login$/)

  await login(page, 'rahasia123')
  await expect(page.getByTestId('jumlah-pending')).toContainText('3')
  await expect(page.getByText('Homestay Pondok Bambu')).toBeVisible()
  if (info.project.name === 'hp') {
    await page.screenshot({ path: 'e2e-screenshots/admin-dashboard-hp.jpg', type: 'jpeg', quality: 60 })
  }

  await page.getByRole('button', { name: 'Menu akun' }).click()
  await page.getByRole('menuitem', { name: 'Logout' }).click()
  await expect(page.getByRole('heading', { name: 'Masuk Admin' })).toBeVisible()
})

test('login salah → pesan tampil, hilang saat isian diubah', async ({ page }) => {
  await mockApi(page)
  await page.goto('/admin/login')
  await login(page, 'salah')
  await expect(page.getByRole('alert')).toHaveText('Email atau password salah.')
  await page.getByLabel('Password').fill('lain')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('dashboard tanpa pengajuan → "Belum ada pengajuan."; menu samping bisa dibuka', async ({ page }, info) => {
  await mockApi(page, { data: { ...dashboard.data, recent: [] } })
  await page.goto('/admin/login')
  await login(page, 'rahasia123')
  await expect(page.getByText('Belum ada pengajuan.')).toBeVisible()

  if (info.project.name === 'hp') {
    await page.getByRole('button', { name: 'Buka menu' }).click()
    await expect(page.getByRole('navigation', { name: 'Menu admin' }).getByText('Dashboard')).toBeVisible()
  } else {
    await page.getByRole('button', { name: 'Ciutkan menu' }).click()
    await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('title', 'Dashboard')
  }
})
