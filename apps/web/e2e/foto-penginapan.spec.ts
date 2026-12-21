// Test UI F12 Foto penginapan. Mock = JSON Kontrak API (docs/plans/2026-12-21-F12-foto-penginapan.md), tanpa backend.
import { expect, test, type Page } from '@playwright/test'
import { detailDraftKontrak, detailTerbitKontrak, pilihanKontrak } from '../src/test-kontrak.ts'
import type { FotoAdmin, PenginapanAdminDetail } from '../src/types/api.ts'

const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })
const API = 'http://api.test/api/admin/accommodations/26'
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const foto = (key: string): FotoAdmin => ({ key, url: `https://example.test/${key}.png` })
const [f1, f2, f3] = [foto('k1'), foto('k2'), foto('k3')]
const galatTerakhir = { message: 'Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.', errors: { photo: ['Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.'] } }
const galatFormat = { message: 'Format harus JPG, PNG, atau WebP.', errors: { photo: ['Format harus JPG, PNG, atau WebP.'] } }

async function buka(page: Page, detail: PenginapanAdminDetail) {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', '1|abc')
    localStorage.setItem('admin_token_expires_at', new Date(Date.now() + 86_400_000).toISOString())
  })
  await page.route('https://example.test/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }))
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(json(pilihanKontrak)))
  await page.route(API, (r) => r.fulfill(json({ data: detail })))
  await page.goto('/admin/penginapan/26')
  await expect(page.getByRole('region', { name: 'Foto penginapan' })).toBeVisible()
}

const penginapan = (page: Page) => page.getByRole('region', { name: 'Foto penginapan' })
const fotoPenginapan = (page: Page) => penginapan(page).getByRole('img', { name: /^Foto penginapan \d/ })

test('unggah beberapa foto: 1 gagal (422) tidak menghentikan yang lain', async ({ page }, info) => {
  await buka(page, { ...detailDraftKontrak, photos: [f1] })
  let n = 0
  await page.route(`${API}/photos`, async (r) => {
    n++
    if (n === 2) return r.fulfill(json(galatFormat, 422))
    await r.fulfill(json({ data: n === 1 ? [f1, f2] : [f1, f2, f3] }, 201))
  })
  const file = (name: string) => ({ name, mimeType: 'image/png', buffer: PNG })
  await penginapan(page).locator('input[type=file]').setInputFiles([file('satu.png'), file('rusak.png'), file('tiga.png')])
  await expect(penginapan(page).getByText('Format harus JPG, PNG, atau WebP.')).toBeVisible()
  await expect(fotoPenginapan(page)).toHaveCount(3)
  expect(n).toBe(3)
  if (info.project.name.toLowerCase().includes('hp') || info.project.name.toLowerCase().includes('mobile')) {
    await page.screenshot({ path: 'e2e-screenshots/foto-penginapan-hp.jpg', type: 'jpeg', quality: 60 })
  }
})

test('Jadikan utama: urutan berubah sesuai daftar dari server', async ({ page }) => {
  await buka(page, { ...detailDraftKontrak, photos: [f1, f2, f3] })
  let badan: unknown
  await page.route(`${API}/photos/order`, async (r) => {
    badan = r.request().postDataJSON()
    await r.fulfill(json({ data: [f3, f1, f2] }))
  })
  await penginapan(page).getByRole('button', { name: 'Jadikan foto 3 utama' }).click()
  await expect(fotoPenginapan(page).first()).toHaveAttribute('src', f3.url)
  expect(badan).toEqual({ keys: [f3.key, f1.key, f2.key] })
})

test('hapus foto utama: foto berikutnya jadi utama', async ({ page }) => {
  await buka(page, { ...detailDraftKontrak, photos: [f1, f2] })
  await page.route(`${API}/photos/${f1.key}`, (r) => r.fulfill(json({ data: [f2] })))
  await penginapan(page).getByRole('button', { name: 'Hapus foto 1' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(fotoPenginapan(page)).toHaveCount(1)
  await expect(fotoPenginapan(page).first()).toHaveAttribute('src', f2.url)
  await expect(penginapan(page).getByText('Utama')).toBeVisible()
})

test('penginapan terbit: hapus foto terakhir ditolak, pesan di dialog, foto tetap', async ({ page }) => {
  await buka(page, { ...detailTerbitKontrak, photos: [f1] })
  await page.route(`${API}/photos/${f1.key}`, (r) => r.fulfill(json(galatTerakhir, 422)))
  await penginapan(page).getByRole('button', { name: 'Hapus foto 1' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.')
  await page.getByRole('dialog').getByRole('button', { name: 'Batal' }).click()
  await expect(fotoPenginapan(page)).toHaveCount(1)
})
