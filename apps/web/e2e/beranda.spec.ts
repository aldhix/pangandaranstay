import { expect, test } from '@playwright/test'

const API = 'http://api.test/api'

test('halaman awal: API terhubung (mock health)', async ({ page }, info) => {
  await page.route(`${API}/health`, (route) => route.fulfill({ json: { status: 'ok' } }))
  await page.goto('/')
  await expect(page.getByText('API terhubung')).toBeVisible()
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/beranda-hp.jpg', type: 'jpeg', quality: 60 })
})
