// Test UI F01 Katalog. Mock = bentuk JSON Kontrak API (docs/plans/2026-12-20-F01-katalog.md), tanpa backend.
import { expect, test, type Page } from '@playwright/test'

const pilihan = {
  categories: [
    { id: 1, name: 'Hotel' },
    { id: 2, name: 'Villa' },
  ],
  locations: [{ id: 1, name: 'Pantai Pangandaran' }],
  facilities: { accommodation: [{ key: 'wifi', label: 'Wi-Fi' }], room: [{ key: 'ac', label: 'AC' }] },
  price_ranges: [{ key: 'lt300', label: '< 300rb', min: null, max: 300000 }],
  day_types: [{ key: 'weekday', label: 'Weekday' }],
}

const baris = (id: number, name: string, category: { id: number; name: string }) => ({
  id,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  category,
  location: { id: 1, name: 'Pantai Pangandaran' },
  image: null as string | null,
  price_from: 450000 + id * 1000,
  day_type: null,
  updated_at: '2026-12-20T08:00:00.000000Z',
})
const hotel = { id: 1, name: 'Hotel' }
const villa = { id: 2, name: 'Villa' }

// 13 penginapan: 12 di halaman 1, 1 di halaman 2. Villa hanya 2.
const semua = [
  ...Array.from({ length: 11 }, (_, i) => baris(i + 1, `Hotel Contoh ${i + 1}`, hotel)),
  baris(12, 'Villa Karang Hawu', villa),
  baris(13, 'Villa Batu Karas', villa),
]

const meta = (page: number, last: number, total: number) => ({ current_page: page, last_page: last, per_page: 12, total })
const ok = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

async function pasangApi(page: Page, opsi: { kosong?: boolean } = {}) {
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(ok(pilihan)))
  await page.route('http://api.test/api/accommodations?*', (r) => {
    const q = new URL(r.request().url()).searchParams
    if (opsi.kosong && q.has('category_id')) return r.fulfill(ok({ data: [], meta: meta(1, 1, 0) }))
    let data = semua
    if (q.get('category_id')) data = data.filter((d) => String(d.category.id) === q.get('category_id'))
    const hal = Number(q.get('page') ?? 1)
    const last = Math.max(1, Math.ceil(data.length / 12))
    return r.fulfill(ok({ data: data.slice((hal - 1) * 12, hal * 12), meta: meta(hal, last, data.length) }))
  })
}

test('card tampil, chip kategori mengubah URL dan memfilter', async ({ page }, info) => {
  await pasangApi(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Temukan penginapan terbaik untuk liburanmu.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hotel Contoh 1', exact: true })).toBeVisible()
  await expect(page.getByText('13 penginapan')).toBeVisible()
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/beranda-hp.jpg', type: 'jpeg', quality: 60 })

  await page.getByRole('button', { name: 'Villa' }).click()
  await expect(page).toHaveURL(/\?kategori=2$/)
  await expect(page.getByText('2 penginapan')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Villa Karang Hawu' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hotel Contoh 1', exact: true })).toHaveCount(0)
})

test('"Muat lebih banyak" menambah card sampai habis', async ({ page }) => {
  await pasangApi(page)
  await page.goto('/')
  await expect(page.getByRole('article')).toHaveCount(12)
  await page.getByRole('button', { name: /Muat lebih banyak/ }).click()
  await expect(page.getByRole('article')).toHaveCount(13)
  await expect(page.getByRole('button', { name: /Muat lebih banyak/ })).toHaveCount(0)
})

test('hasil kosong: Reset filter mengembalikan daftar', async ({ page }) => {
  await pasangApi(page, { kosong: true })
  await page.goto('/?kategori=2')
  await expect(page.getByText('Penginapan tidak ditemukan')).toBeVisible()
  await page.getByRole('button', { name: 'Reset filter' }).click()
  await expect(page.getByRole('heading', { name: 'Hotel Contoh 1', exact: true })).toBeVisible()
  await expect(page).not.toHaveURL(/kategori/)
})
