// Test UI F02 Filter lanjutan. Mock = bentuk JSON Kontrak API (docs/plans/2026-12-20-F02-filter-lanjutan.md), tanpa backend.
import { expect, test, type Page } from '@playwright/test'

const opsi = {
  categories: [
    { id: 1, name: 'Hotel' },
    { id: 2, name: 'Villa' },
  ],
  locations: [{ id: 1, name: 'Pantai Pangandaran' }],
  facilities: {
    accommodation: [
      { key: 'wifi', label: 'Wi-Fi' },
      { key: 'parking', label: 'Parkir' },
    ],
    room: [
      { key: 'ac', label: 'AC' },
      { key: 'tv', label: 'TV' },
    ],
  },
  price_ranges: [
    { key: 'lt300', label: '< 300rb', min: null, max: 300000 },
    { key: '300_500', label: '300–500rb', min: 300000, max: 500000 },
    { key: '500_1000', label: '500rb–1jt', min: 500000, max: 1000000 },
    { key: 'gt1000', label: '≥ 1jt', min: 1000000, max: null },
  ],
  day_types: [
    { key: 'weekday', label: 'Weekday' },
    { key: 'weekend', label: 'Weekend' },
    { key: 'holiday', label: 'Libur' },
  ],
}

const hotel = (hari: { key: string; label: string } | null, harga: number) => ({
  id: 1,
  slug: 'hotel-surya-pantai',
  name: 'Hotel Surya Pantai',
  category: { id: 1, name: 'Hotel' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  image: null as string | null,
  price_from: harga,
  day_type: hari,
  updated_at: '2026-12-20T08:00:00.000000Z',
})

const meta = (total: number) => ({ current_page: 1, last_page: 1, per_page: 12, total })
const ok = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

async function pasangApi(page: Page, opt: { kosongBilaFilter?: boolean } = {}) {
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(ok(opsi)))
  await page.route('http://api.test/api/accommodations?*', (r) => {
    const q = new URL(r.request().url()).searchParams
    const aktif = q.has('day_type') || q.has('facilities')
    if (opt.kosongBilaFilter && aktif) return r.fulfill(ok({ data: [], meta: meta(0) }))
    const weekend = q.get('day_type') === 'weekend'
    const data = [weekend ? hotel({ key: 'weekend', label: 'Weekend' }, 350000) : hotel(null, 300000)]
    return r.fulfill(ok({ data, meta: meta(1) }))
  })
}

test('panel: Weekend + 1 fasilitas -> Tampilkan -> URL, label "Weekend", tombol "Filter (2)"', async ({ page }, info) => {
  await pasangApi(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hotel Surya Pantai' })).toBeVisible()
  await page.getByRole('button', { name: 'Filter', exact: true }).click()
  const dlg = page.getByRole('dialog', { name: 'Filter' })
  await expect(dlg).toBeVisible()
  await dlg.locator('label', { hasText: 'Weekend' }).click() // label terlihat: Playwright menunggu panel selesai bergeser
  await expect(dlg.getByRole('radio', { name: 'Weekend' })).toBeChecked()
  await dlg.getByRole('button', { name: 'Wi-Fi' }).click()
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/filter-hp.jpg', type: 'jpeg', quality: 60 })
  await dlg.getByRole('button', { name: /^Tampilkan \d+ penginapan$/ }).click()
  await expect(dlg).toHaveCount(0)
  await expect(page).toHaveURL(/hari=weekend/)
  await expect(page).toHaveURL(/fasilitas=wifi/)
  await expect(page.getByRole('article').getByText('Weekend')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Filter (2)' })).toBeVisible()
})

test('Reset di panel mengosongkan filter; hasil kosong menampilkan "Reset filter"', async ({ page }) => {
  await pasangApi(page, { kosongBilaFilter: true })
  await page.goto('/?hari=weekend&fasilitas=wifi')
  await expect(page.getByText('Penginapan tidak ditemukan')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reset filter' })).toBeVisible()

  await page.getByRole('button', { name: 'Filter (2)' }).click()
  const dlg = page.getByRole('dialog', { name: 'Filter' })
  await expect(dlg.getByRole('button', { name: 'Wi-Fi' })).toHaveAttribute('aria-pressed', 'true')
  await dlg.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(dlg.getByRole('button', { name: 'Wi-Fi' })).toHaveAttribute('aria-pressed', 'false')
  await expect(dlg.getByRole('radio', { name: 'Semua' })).toBeChecked()
  await dlg.getByRole('button', { name: /^Tampilkan \d+ penginapan$/ }).click()
  await expect(page).not.toHaveURL(/hari|fasilitas/)
  await expect(page.getByRole('heading', { name: 'Hotel Surya Pantai' })).toBeVisible()
})
