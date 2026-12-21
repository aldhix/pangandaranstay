// Test UI F11 Kelola penginapan. Mock = JSON Kontrak API (docs/plans/2026-12-21-F11-kelola-penginapan.md) + detail F08, tanpa backend.
import { expect, test, type Page } from '@playwright/test'
import { daftarKosongKontrak, detailDraftKontrak, detailTerbitKontrak, pilihanKontrak } from '../src/test-kontrak.ts'

const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })
const API = 'http://api.test/api'
const draftBaru = { ...detailDraftKontrak, id: 40, name: 'Penginapan Baru', maps_url: null }
const galatBelumLengkap = { message: 'Belum lengkap: Tautan Google Maps. Lengkapi dulu atau tarik ke draft.', errors: { missing: ['Tautan Google Maps'] } }

async function siapkan(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', '1|abc')
    localStorage.setItem('admin_token_expires_at', new Date(Date.now() + 86_400_000).toISOString())
  })
  await page.route(`${API}/catalog/options`, (r) => r.fulfill(json(pilihanKontrak)))
  await page.route(`${API}/admin/accommodations?*`, (r) => r.fulfill(json(daftarKosongKontrak)))
}

test('tambah draft: isi info dasar, simpan, terbuka di halaman tinjau', async ({ page }) => {
  await siapkan(page)
  let badan: unknown
  await page.route(`${API}/admin/accommodations`, async (r) => {
    badan = r.request().postDataJSON()
    await r.fulfill(json({ data: draftBaru }, 201))
  })
  await page.route(`${API}/admin/accommodations/40`, (r) => r.fulfill(json({ data: draftBaru })))

  await page.goto('/admin/penginapan/baru')
  await page.getByLabel('Nama penginapan').fill('Penginapan Baru')
  await page.getByLabel('Kategori').selectOption({ label: 'Hotel' })
  await page.getByLabel('Kawasan').selectOption({ label: 'Pantai Pangandaran' })
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Lanjut/ }).click()
  await page.getByLabel('Nama tipe kamar').fill('Standar')
  await page.getByRole('button', { name: /Lanjut/ }).click()
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Penginapan Baru' })).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/penginapan\/40$/)
  expect(badan).toMatchObject({ name: 'Penginapan Baru', maps_url: null, room_types: [{ id: null, name: 'Standar', capacity: null }] })
})

test('ubah penginapan terbit tanpa Maps ditolak "Belum lengkap" dan data tetap', async ({ page }) => {
  await siapkan(page)
  await page.route(`${API}/admin/accommodations/26`, async (r) => {
    if (r.request().method() === 'PUT') await r.fulfill(json(galatBelumLengkap, 422))
    else await r.fulfill(json({ data: detailTerbitKontrak }))
  })
  await page.goto('/admin/penginapan/26/ubah')
  await expect(page.getByLabel('Nama penginapan')).toHaveValue('Hotel Pasir Putih')
  await page.getByRole('button', { name: /2\. Lokasi/ }).click()
  await page.getByLabel(/Link Google Maps/).fill('')
  await page.getByRole('button', { name: /5\. Periksa/ }).click()
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Belum lengkap: Tautan Google Maps. Lengkapi dulu atau tarik ke draft.' })).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/penginapan\/26\/ubah$/)
  await expect(page.getByRole('button', { name: 'Simpan', exact: true })).toBeEnabled()
})

test('hapus dari halaman tinjau → konfirmasi → kembali ke daftar', async ({ page }) => {
  await siapkan(page)
  let dihapus = 0
  await page.route(`${API}/admin/accommodations/26`, async (r) => {
    if (r.request().method() === 'DELETE') {
      dihapus++
      await r.fulfill({ status: 204 })
    } else await r.fulfill(json({ data: detailTerbitKontrak }))
  })
  await page.goto('/admin/penginapan/26')
  await expect(page.getByRole('heading', { name: 'Hotel Pasir Putih' })).toBeVisible()
  await page.getByRole('button', { name: 'Aksi lain' }).click()
  await page.getByRole('menuitem', { name: 'Hapus' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
  await expect(page).toHaveURL(/\/admin\/penginapan$/)
  expect(dihapus).toBe(1)
})

test('mode ubah: skeleton saat memuat, lalu isian terisi', async ({ page }, info) => {
  await siapkan(page)
  let lepas = () => {}
  const tahan = new Promise<void>((r) => (lepas = r))
  await page.route(`${API}/admin/accommodations/26`, async (r) => {
    await tahan
    await r.fulfill(json({ data: detailTerbitKontrak }))
  })
  await page.goto('/admin/penginapan/26/ubah')
  await expect(page.getByTestId('skeleton-form')).toBeVisible()
  lepas()
  await expect(page.getByLabel('Nama penginapan')).toHaveValue('Hotel Pasir Putih')
  await expect(page.getByTestId('skeleton-form')).toHaveCount(0)
  if (info.project.name === 'hp') {
    await page.screenshot({ path: 'e2e-screenshots/ubah-penginapan-hp.jpg', type: 'jpeg', quality: 60 })
  }
})
