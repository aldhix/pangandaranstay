// Test UI F03 Detail. Mock = bentuk JSON Kontrak API (docs/plans/2026-12-20-F03-detail-penginapan.md), tanpa backend.
import { expect, test, type Page } from '@playwright/test'

const pilihan = {
  categories: [{ id: 1, name: 'Hotel' }],
  locations: [{ id: 1, name: 'Pantai Pangandaran' }],
  facilities: { accommodation: [{ key: 'wifi', label: 'Wi-Fi' }], room: [{ key: 'ac', label: 'AC' }] },
  price_ranges: [{ key: 'lt300', label: '< 300rb', min: null, max: 300000 }],
  day_types: [
    { key: 'weekday', label: 'Weekday' },
    { key: 'weekend', label: 'Weekend' },
    { key: 'holiday', label: 'Libur' },
  ],
}

const foto = (n: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="hsl(${n * 60},50%,60%)"/></svg>`)}`

const baris = {
  id: 1,
  slug: 'hotel-surya-pantai',
  name: 'Hotel Surya Pantai',
  category: { id: 1, name: 'Hotel' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  image: null,
  price_from: 450000,
  day_type: null,
  updated_at: '2026-12-20T10:00:00+07:00',
}

const detail = {
  id: 1,
  slug: 'hotel-surya-pantai',
  name: 'Hotel Surya Pantai',
  description: 'Hotel lima menit dari pantai.',
  address: 'Jl. Kidang Pananjung No. 12',
  maps_url: 'https://maps.google.com/?q=Hotel+Surya+Pantai',
  whatsapp_number: '+6281234567890',
  category: { id: 1, name: 'Hotel' },
  location: { id: 1, name: 'Pantai Pangandaran' },
  facilities: [{ key: 'wifi', label: 'Wi-Fi' }],
  images: [foto(1), foto(2), foto(3)],
  room_types: [
    {
      id: 1,
      name: 'Standar',
      capacity: 2,
      facilities: [{ key: 'ac', label: 'AC' }],
      images: [],
      prices: { weekday: 450000, weekend: 550000, holiday: 700000 },
    },
  ],
  price_from: 450000,
  updated_at: '2026-12-20T10:00:00+07:00',
}

const ok = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

async function pasangApi(page: Page) {
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(ok(pilihan)))
  await page.route('http://api.test/api/accommodations?*', (r) =>
    r.fulfill(ok({ data: [baris], meta: { current_page: 1, last_page: 1, per_page: 12, total: 1 } })),
  )
  await page.route(/http:\/\/api\.test\/api\/accommodations\/[^/?]+$/, (r) => {
    if (r.request().url().endsWith('/hotel-surya-pantai')) return r.fulfill(ok({ data: detail }))
    return r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Penginapan tidak ditemukan.' }) })
  })
}

test('katalog → klik card → detail; bar WhatsApp lengket, tautan wa.me berisi nama', async ({ page }, info) => {
  await pasangApi(page)
  await page.goto('/')
  await page.getByRole('heading', { name: 'Hotel Surya Pantai' }).click()
  await expect(page).toHaveURL(/\/penginapan\/hotel-surya-pantai$/)
  await expect(page.getByRole('heading', { name: 'Hotel Surya Pantai', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Standar' })).toBeVisible()

  const wa = page.getByRole('link', { name: 'WhatsApp' })
  await expect(wa).toBeVisible()
  const href = new URL((await wa.getAttribute('href')) ?? '')
  expect(href.origin + href.pathname).toBe('https://wa.me/6281234567890')
  expect(href.searchParams.get('text')).toContain('Hotel Surya Pantai')
  await expect(page.getByRole('link', { name: 'Buka di Maps' })).toHaveAttribute('target', '_blank')

  if (info.project.name === 'hp') {
    // Lengket: tetap terlihat di dasar layar setelah halaman digulir.
    await page.mouse.wheel(0, 2000)
    const kotak = await wa.boundingBox()
    expect(kotak).not.toBeNull()
    expect(kotak!.y + kotak!.height).toBeGreaterThan(844 - 90)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: 'e2e-screenshots/detail-hp.jpg', type: 'jpeg', quality: 60 })
  }
})

test('galeri: geser → "2/3"; ketuk → layar penuh → tutup', async ({ page }) => {
  await pasangApi(page)
  await page.goto('/penginapan/hotel-surya-pantai')
  await expect(page.getByTestId('penanda')).toHaveText('1/3')
  await page.getByRole('list', { name: 'Foto penginapan' }).evaluate((el) => el.scrollTo({ left: el.clientWidth }))
  await expect(page.getByTestId('penanda')).toHaveText('2/3')

  await page.getByRole('button', { name: 'Lihat foto 2 layar penuh' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Tutup' }).click()
  await expect(dialog).toHaveCount(0)
})

test('slug tidak ada (404) → pesan + Kembali ke katalog', async ({ page }) => {
  await pasangApi(page)
  await page.goto('/penginapan/tidak-ada')
  await expect(page.getByRole('heading', { name: 'Penginapan tidak ditemukan' })).toBeVisible()
  await page.getByRole('button', { name: 'Kembali ke katalog' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: 'Hotel Surya Pantai' })).toBeVisible()
})

test('katalog berfilter → detail (tarif hari disorot) → Kembali ke katalog: filter tetap', async ({ page }) => {
  await pasangApi(page)
  await page.route('http://api.test/api/accommodations?*', (r) =>
    r.fulfill(
      ok({
        data: [{ ...baris, price_from: 550000, day_type: { key: 'weekend', label: 'Weekend' } }],
        meta: { current_page: 1, last_page: 1, per_page: 12, total: 1 },
      }),
    ),
  )
  await page.goto('/?kategori=1&hari=weekend')
  await page.getByRole('heading', { name: 'Hotel Surya Pantai' }).click()
  await expect(page).toHaveURL(/\/penginapan\/hotel-surya-pantai\?hari=weekend$/)
  await expect(page.locator('[aria-current]').filter({ hasText: 'Weekend' })).toBeVisible()
  await page.getByRole('button', { name: 'Kembali ke katalog' }).click()
  await expect(page).toHaveURL(/\/\?kategori=1&hari=weekend$/)
  await expect(page.getByRole('heading', { name: 'Hotel Surya Pantai' })).toBeVisible()
})
