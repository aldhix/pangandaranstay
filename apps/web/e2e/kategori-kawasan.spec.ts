// Test UI F10 Kategori & kawasan. Mock = JSON Kontrak API (docs/plans/2026-12-21-F10-kategori-kawasan.md), tanpa backend.
import { expect, test, type Page, type Route } from '@playwright/test'

const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })
const kategori = {
  data: [
    { id: 4, name: 'Guest House', accommodations_count: 0 },
    { id: 1, name: 'Hotel', accommodations_count: 8 },
  ],
}
const glamping = { id: 5, name: 'Glamping', accommodations_count: 0 }

async function siapkan(page: Page, daftar: (r: Route) => Promise<void> | void) {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', '1|abc')
    localStorage.setItem('admin_token_expires_at', new Date(Date.now() + 86_400_000).toISOString())
  })
  await page.route('http://api.test/api/admin/categories**', daftar)
}

test('alur utama: tambah (422 lalu berhasil), ubah, hapus nonaktif + tooltip', async ({ page }, info) => {
  let data = [...kategori.data]
  let post = 0
  await siapkan(page, async (r) => {
    const req = r.request()
    if (req.method() === 'POST') {
      post++
      const { name } = req.postDataJSON() as { name: string }
      if (name.toLowerCase() === 'hotel') return r.fulfill(json({ message: 'Nama sudah dipakai.', errors: { name: ['Nama sudah dipakai.'] } }, 422))
      data = [...data, glamping]
      return r.fulfill(json({ data: glamping }, 201))
    }
    if (req.method() === 'PUT') {
      data = data.map((d) => (d.id === 4 ? { ...d, name: 'Guesthouse' } : d))
      return r.fulfill(json({ data: data.find((d) => d.id === 4) }))
    }
    return r.fulfill(json({ data }))
  })

  await page.goto('/admin/kategori-kawasan')
  if (info.project.name !== 'hp') await expect(page.getByRole('link', { name: 'Kategori & Kawasan' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Hotel', { exact: true })).toBeVisible()

  const hapusHotel = page.getByRole('button', { name: 'Masih dipakai 8 penginapan' })
  await expect(hapusHotel).toBeDisabled()
  await expect(hapusHotel.locator('..')).toHaveAttribute('title', 'Masih dipakai 8 penginapan')

  await page.getByRole('button', { name: 'Tambah' }).click()
  const dialog = page.getByRole('dialog', { name: 'Tambah kategori' })
  await dialog.getByLabel('Nama').fill('hotel')
  await dialog.getByRole('button', { name: 'Simpan' }).click()
  await expect(dialog.getByText('Nama sudah dipakai.')).toBeVisible()
  await dialog.getByLabel('Nama').fill('Glamping')
  await dialog.getByRole('button', { name: 'Simpan' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Glamping', { exact: true })).toBeVisible()
  expect(post).toBe(2)

  await page.getByRole('button', { name: 'Ubah Guest House' }).click()
  const ubah = page.getByRole('dialog', { name: 'Ubah kategori' })
  await expect(ubah.getByLabel('Nama')).toHaveValue('Guest House')
  await ubah.getByLabel('Nama').fill('Guesthouse')
  await ubah.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Guesthouse', { exact: true })).toBeVisible()

  if (info.project.name === 'hp') {
    await page.screenshot({ path: 'e2e-screenshots/kategori-kawasan-hp.jpg', type: 'jpeg', quality: 60 })
  }
})

test('skeleton saat memuat; "Belum ada data" bila kosong', async ({ page }) => {
  let lepas: () => void = () => {}
  const tahan = new Promise<void>((r) => (lepas = r))
  await siapkan(page, async (r) => {
    await tahan
    await r.fulfill(json({ data: [] }))
  })
  await page.goto('/admin/kategori-kawasan')
  await expect(page.getByTestId('skeleton-acuan')).toBeVisible()
  lepas()
  await expect(page.getByText('Belum ada data.')).toBeVisible()
})
