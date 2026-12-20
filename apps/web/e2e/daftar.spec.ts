// Test UI F05 Daftarkan penginapan. Mock = JSON Kontrak API (docs/plans/2026-12-20-F05-daftar-penginapan.md), tanpa backend.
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
const json = (status: number, body: unknown) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })

// Pengganti skrip Cloudflare: widget langsung memberi token uji.
const SKRIP_TURNSTILE = `window.turnstile = { render: (el, o) => { setTimeout(() => o.callback('token-uji'), 0); return 'w1' }, reset: () => {}, remove: () => {} }`

async function pasangApi(page: Page, submissions: { posts: string[] }) {
  await page.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: SKRIP_TURNSTILE }))
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(json(200, opsi)))
  await page.route('http://api.test/api/accommodations?*', (r) => r.fulfill(json(200, { data: [], meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 } })))
  await page.route('http://api.test/api/submissions', (r) => {
    submissions.posts.push(r.request().postData() ?? '')
    return r.fulfill(json(201, { data: { id: 12 } }))
  })
}

const lanjut = (page: Page) => page.getByRole('button', { name: /Lanjut/ }).click()
const fotoUji = { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }

test('navbar -> /daftar -> 6 langkah -> Kirim -> layar sukses (screenshot HP)', async ({ page }, info) => {
  const sub = { posts: [] as string[] }
  await pasangApi(page, sub)
  await page.goto('/')
  await page.getByRole('link', { name: 'Daftarkan penginapan' }).click()
  await expect(page).toHaveURL(/\/daftar$/)
  await expect(page.getByText('Langkah 1 dari 6')).toBeVisible()
  await page.getByLabel(/Nama penanggung jawab/).fill('Budi')
  await page.getByLabel(/Nomor WhatsApp/).fill('0812 3456 7890')
  await lanjut(page)
  await page.getByLabel(/Nama penginapan/).fill('Villa Karang')
  await page.getByLabel(/Kategori/).selectOption('2')
  await page.getByLabel(/Kawasan/).selectOption('1')
  await page.getByLabel(/Deskripsi/).fill('Villa dekat pantai barat dengan kolam renang.')
  await lanjut(page)
  await page.getByLabel(/Alamat lengkap/).fill('Jl. Pantai No. 1')
  await page.getByLabel(/Link Google Maps/).fill('https://maps.app.goo.gl/abc')
  await lanjut(page)
  await page.getByLabel(/Tambah foto penginapan/i).setInputFiles(fotoUji)
  await expect(page.getByAltText('Foto 1')).toBeVisible()
  await lanjut(page)
  await page.getByLabel(/Nama tipe kamar/).fill('Deluxe')
  await page.getByLabel(/Kapasitas/).fill('2')
  await page.getByLabel(/Tarif weekday/).fill('400000')
  await page.getByLabel(/Tarif weekend/).fill('500000')
  await page.getByLabel(/Tarif libur/).fill('600000')
  await lanjut(page)
  await expect(page.getByText('Langkah 6 dari 6')).toBeVisible()
  await page.getByRole('checkbox').check()
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/daftar-hp.jpg', type: 'jpeg', quality: 60 })
  await page.getByRole('button', { name: 'Daftarkan penginapan' }).click()
  await expect(page.getByRole('heading', { name: 'Pengajuan terkirim' })).toBeVisible()
  await expect(page.getByText('Admin akan menghubungi lewat WhatsApp.')).toBeVisible()
  expect(sub.posts).toHaveLength(1)
  expect(sub.posts[0]).toContain('name="turnstile_token"')
  expect(sub.posts[0]).toContain('token-uji')
  await expect(page.getByRole('link', { name: /Kembali ke katalog/ })).toHaveAttribute('href', '/')
})

test('Lanjut dengan isian kosong -> pesan; refresh di langkah 3 -> isian langkah 1-2 masih ada', async ({ page }) => {
  await pasangApi(page, { posts: [] })
  await page.goto('/daftar')
  await expect(page.getByText('Langkah 1 dari 6')).toBeVisible()
  await lanjut(page)
  await expect(page.getByText('Nama penanggung jawab wajib diisi.')).toBeVisible()
  await expect(page.getByText('Langkah 1 dari 6')).toBeVisible()
  await page.getByLabel(/Nama penanggung jawab/).fill('Budi')
  await page.getByLabel(/Nomor WhatsApp/).fill('081234567890')
  await lanjut(page)
  await page.getByLabel(/Nama penginapan/).fill('Villa Karang')
  await page.getByLabel(/Kategori/).selectOption('2')
  await page.getByLabel(/Kawasan/).selectOption('1')
  await page.getByLabel(/Deskripsi/).fill('Villa dekat pantai barat dengan kolam renang.')
  await lanjut(page)
  await expect(page.getByText('Langkah 3 dari 6')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Langkah 3 dari 6')).toBeVisible()
  await page.getByRole('button', { name: /Kembali/ }).click()
  await expect(page.getByLabel(/Nama penginapan/)).toHaveValue('Villa Karang')
  await page.getByRole('button', { name: /Kembali/ }).click()
  await expect(page.getByLabel(/Nama penanggung jawab/)).toHaveValue('Budi')
})
