// Test UI F09 Kontak admin + Tentang. Tanpa endpoint baru; katalog Beranda dijawab kosong.
import { expect, test } from '@playwright/test'

const ok = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
const pilihan = { categories: [], locations: [], facilities: { accommodation: [], room: [] }, price_ranges: [], day_types: [] }

test('footer Beranda → Tentang → tombol WhatsApp admin', async ({ page }, info) => {
  await page.route('http://api.test/api/catalog/options', (r) => r.fulfill(ok(pilihan)))
  await page.route('http://api.test/api/accommodations?*', (r) =>
    r.fulfill(ok({ data: [], meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 } })),
  )
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  await expect(footer.getByRole('link', { name: 'Hubungi admin' })).toHaveAttribute('href', /^https:\/\/wa\.me\/6281234567890\?text=/)
  await footer.getByRole('link', { name: 'Tentang' }).click()

  await expect(page).toHaveURL(/\/tentang$/)
  await expect(page).toHaveTitle('Tentang · PangandaranStay')
  const tombol = page.getByRole('link', { name: 'Hubungi admin via WhatsApp' })
  await expect(tombol).toHaveAttribute('href', /^https:\/\/wa\.me\/6281234567890\?text=/)
  await expect(tombol).toHaveAttribute('target', '_blank')
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/tentang-hp.jpg', type: 'jpeg', quality: 60, fullPage: true })
})
