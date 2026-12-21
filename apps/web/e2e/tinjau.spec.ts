// Test UI F08 Daftar + tinjau penginapan admin. Mock = JSON Kontrak API (docs/plans/2026-12-21-F08-tinjau-pengajuan.md), tanpa backend.
import { expect, test, type Page, type Route } from '@playwright/test'
import {
  daftarKosongKontrak,
  daftarPendingKontrak,
  detailDitolakKontrak,
  detailPendingKontrak,
  detailTerbitBaruKontrak,
  detailTidakLengkapKontrak,
  pilihanKontrak,
} from '../src/test-kontrak.ts'

const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })
const dashboard = {
  data: {
    counts: [
      { status: 'pending', label: 'Menunggu tinjauan', total: 2 },
      { status: 'published', label: 'Terbit', total: 24 },
      { status: 'draft', label: 'Draft', total: 2 },
      { status: 'rejected', label: 'Ditolak', total: 1 },
    ],
    recent: [{ id: 31, name: 'Homestay Pondok Bambu', location: 'Batu Karas', submitted_at: '2026-12-21T02:15:00Z' }],
  },
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

async function siapkan(page: Page, daftar: (r: Route) => Promise<void> | void = (r) => r.fulfill(json(daftarPendingKontrak))) {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', '1|abc')
    localStorage.setItem('admin_token_expires_at', new Date(Date.now() + 86_400_000).toISOString())
  })
  await page.route('https://example.test/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }))
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(json(pilihanKontrak)))
  await page.route('http://api.test/api/admin/dashboard', (r) => r.fulfill(json(dashboard)))
  await page.route('http://api.test/api/admin/accommodations?*', daftar)
}

test('alur utama: dashboard → daftar → tinjau → Publikasikan → Terbit', async ({ page }, info) => {
  await siapkan(page)
  await page.route('http://api.test/api/admin/accommodations/31', (r) => r.fulfill(json({ data: detailPendingKontrak })))
  let terkirim = 0
  await page.route('http://api.test/api/admin/accommodations/31/publish', async (r) => {
    terkirim++
    await r.fulfill(json({ data: detailTerbitBaruKontrak }))
  })

  await page.goto('/admin')
  await page.getByTestId('jumlah-pending').click()
  await expect(page).toHaveURL(/\/admin\/penginapan\?status=pending/)
  await expect(page.getByRole('tab', { name: 'Menunggu tinjauan' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('link', { name: 'Homestay Pondok Bambu' }).click()
  await expect(page.getByRole('heading', { name: 'Homestay Pondok Bambu' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publikasikan' })).toBeEnabled()
  await page.getByRole('button', { name: 'Publikasikan' }).click()
  await expect(page.getByText('Terbit', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tarik ke draft' })).toBeVisible()
  expect(terkirim).toBe(1)
  if (info.project.name === 'hp') {
    await page.screenshot({ path: 'e2e-screenshots/tinjau-hp.jpg', type: 'jpeg', quality: 60 })
  }
})

test('Tolak dengan alasan → label Ditolak + alasan tampil', async ({ page }) => {
  await siapkan(page)
  await page.route('http://api.test/api/admin/accommodations/31', (r) => r.fulfill(json({ data: detailPendingKontrak })))
  let badan: unknown
  await page.route('http://api.test/api/admin/accommodations/31/reject', async (r) => {
    badan = r.request().postDataJSON()
    await r.fulfill(json({ data: detailDitolakKontrak }))
  })

  await page.goto('/admin/penginapan/31')
  await page.getByRole('button', { name: 'Aksi lain' }).click()
  await page.getByRole('menuitem', { name: 'Tolak' }).click()
  await page.getByLabel(/Alasan penolakan/).fill('Foto buram')
  await page.getByRole('dialog').getByRole('button', { name: 'Tolak' }).click()
  await expect(page.getByText('Ditolak', { exact: true })).toBeVisible()
  await expect(page.getByText('Foto buram')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pindah ke draft' })).toBeVisible()
  expect(badan).toEqual({ reason: 'Foto buram' })
})

test('belum lengkap → Publikasikan nonaktif + daftar kurang', async ({ page }) => {
  await siapkan(page)
  await page.route('http://api.test/api/admin/accommodations/30', (r) => r.fulfill(json({ data: detailTidakLengkapKontrak })))
  await page.goto('/admin/penginapan/30')
  await expect(page.getByRole('heading', { name: 'Villa Karang Hijau' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publikasikan' })).toBeDisabled()
  await expect(page.getByText('Belum lengkap:')).toBeVisible()
  await expect(page.getByText('Tautan Google Maps').first()).toBeVisible()
})

test('daftar: skeleton saat memuat; kosong → "Belum ada penginapan."', async ({ page }) => {
  let lepas = () => {}
  const tahan = new Promise<void>((r) => (lepas = r))
  await siapkan(page, async (r) => {
    await tahan
    await r.fulfill(json(daftarKosongKontrak))
  })
  await page.goto('/admin/penginapan')
  await expect(page.getByTestId('skeleton-daftar')).toBeVisible()
  lepas()
  await expect(page.getByText('Belum ada penginapan.')).toBeVisible()
  await expect(page.getByTestId('skeleton-daftar')).toHaveCount(0)
})
