import { expect, test } from '@playwright/test'

test('beranda: judul dan card tampil (data tiruan 4a)', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Temukan penginapan terbaik untuk liburanmu.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hotel Surya Pantai' })).toBeVisible()
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/beranda-hp.jpg', type: 'jpeg', quality: 60 })
})
