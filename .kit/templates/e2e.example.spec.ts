// CONTOH test UI (Playwright), kit v1.4.11. Salin pola ke <app web>/e2e/<fitur>.spec.ts, lalu hapus contoh ini.
// Aturan: mock = salinan persis JSON Kontrak API di plan (tipe dari src/types/api.ts); cari elemen lewat
// role/teks yang dilihat pengguna (getByRole, getByText), bukan class CSS; tiap butir "Test UI" di plan = 1 test.
import { test, expect, type Page } from '@playwright/test';

const API = 'http://api.test/api';
const daftar = { data: [{ id: 1, name: 'Ani', status: 'aktif' }], meta: { current_page: 1, last_page: 1, per_page: 20, total: 1 } };

async function mockDaftar(page: Page, tundaMs = 0) {
  await page.route(`${API}/students**`, async (route) => {
    if (tundaMs) await new Promise((r) => setTimeout(r, tundaMs));
    await route.fulfill({ json: daftar });
  });
}

test('alur utama: daftar siswa tampil', async ({ page }, info) => {
  await mockDaftar(page);
  await page.goto('/students');
  await expect(page.getByText('Ani')).toBeVisible();
  // 1 screenshot HP per halaman baru (jpeg kecil, layar saja = hemat token), untuk dicek reviewer (folder tidak ikut Git)
  if (info.project.name === 'hp') await page.screenshot({ path: 'e2e-screenshots/students-hp.jpg', type: 'jpeg', quality: 60 });
});

test('skeleton tampil saat memuat', async ({ page }) => {
  await mockDaftar(page, 500);
  await page.goto('/students');
  await expect(page.getByTestId('skeleton')).toBeVisible();
  await expect(page.getByText('Ani')).toBeVisible();
});

test('klik ganda "Keluarkan" → satu permintaan, tombol nonaktif saat menyimpan', async ({ page }) => {
  await mockDaftar(page);
  let jumlah = 0;
  await page.route(`${API}/students/1/exit`, async (route) => {
    jumlah++;
    await new Promise((r) => setTimeout(r, 300));
    await route.fulfill({ json: { data: { id: 1, name: 'Ani', status: 'keluar' } } });
  });
  await page.goto('/students');
  const tombol = page.getByRole('button', { name: 'Keluarkan' });
  await tombol.dblclick();
  await expect(tombol).toBeDisabled();
  await expect(page.getByText('Keluar')).toBeVisible();
  expect(jumlah).toBe(1);
});

test('error 422 tampil di dekat isian dan hilang saat isian diubah', async ({ page }) => {
  await mockDaftar(page);
  await page.route(`${API}/students`, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 422, json: { message: 'Nama wajib diisi.', errors: { name: ['Nama wajib diisi.'] } } })
      : route.fallback(),
  );
  await page.goto('/students/new');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Nama wajib diisi.')).toBeVisible();
  await page.getByLabel('Nama').fill('Budi');
  await expect(page.getByText('Nama wajib diisi.')).toBeHidden();
});

test('dua tab: data tab kedua tidak ditimpa balasan lama', async ({ context }) => {
  const a = await context.newPage();
  const b = await context.newPage();
  for (const p of [a, b]) await mockDaftar(p);
  await a.goto('/students');
  await b.goto('/students');
  // ... aksi di tab a, lalu muat ulang tab b dan pastikan nilainya = nilai terbaru dari server (mock)
  await expect(b.getByText('Ani')).toBeVisible();
});
