# PangandaranStay

Katalog penginapan wisata di Kabupaten Pangandaran: hotel, villa, homestay, resort, dan guest house.

- **Wisatawan** mencari, memfilter, dan membandingkan penginapan, lalu menghubungi pengelola lewat WhatsApp. Tanpa login, tanpa reservasi, tanpa pembayaran.
- **Pemilik/pengelola** mengajukan penginapan lewat formulir tanpa akun.
- **Admin** memverifikasi pengajuan, lalu menerbitkan atau menolaknya, serta mengelola data.

Dibuat dengan Lean Vibe Kit, karya [Aldhi Xar](https://aldhixar.com).

## Fitur

| Kode | Fitur |
|---|---|
| F01–F02 | Katalog dengan pencarian dan filter (kategori, kawasan, harga, fasilitas) |
| F03–F04 | Halaman detail penginapan (tipe kamar, tarif, foto, peta) + SEO |
| F05–F06 | Formulir "Daftarkan Penginapan" dengan foto dan anti-spam Turnstile |
| F07–F08 | Login admin, dashboard, tinjau pengajuan (terbitkan/tolak) |
| F09 | Tombol hubungi admin lewat WhatsApp + halaman Tentang |
| F10–F12 | Kelola kategori, kawasan, penginapan, tipe kamar, fasilitas, dan foto |

Rincian tiap fitur: [docs/plans/](docs/plans/). Kebutuhan produk: [docs/PRD.md](docs/PRD.md).

## Teknologi

| Bagian | Folder | Teknologi | Hosting |
|---|---|---|---|
| API | [apps/api](apps/api) | Laravel 13 (PHP 8.4), Sanctum (token Bearer), MySQL | Laravel Cloud |
| Web | [apps/web](apps/web) | React 19, Vite 8, Tailwind CSS v4, React Router | Cloudflare Pages |
| Foto | - | Laravel local storage (lokal), Cloudflare R2 (staging/production) | Cloudflare R2 |

Web dan API berjalan di domain terpisah (CORS diatur lewat `CORS_ALLOWED_ORIGINS`).

## Struktur folder

```
apps/api/     Laravel REST API
apps/web/     React + Vite (halaman publik dan dashboard admin)
docs/         PRD, plan fitur, keputusan, panduan deploy
scripts/      perintah harian (dev, test, simpan, rilis)
PROJECT.yaml  daftar aplikasi dan perintahnya
```

## Menjalankan di lokal

Kebutuhan: PHP 8.4 + Composer, Node.js + npm, MySQL.

1. Pasang dependensi:
   ```bash
   (cd apps/api && composer install)
   (cd apps/web && npm ci)
   ```
2. Buat file env (sekali), lalu isi nilainya (password database, `ADMIN_PASSWORD`):
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```
3. Siapkan database (buat dulu database `pangandaranstay` di MySQL):
   ```bash
   cd apps/api
   php artisan key:generate
   php artisan migrate --seed
   php artisan storage:link
   cd ../..
   ```
4. Jalankan API dan web sekaligus:
   ```bash
   scripts/dev.sh
   ```
   - Web: http://localhost:5173
   - API: http://localhost:8000
   - Admin: http://localhost:5173/admin (email dari `ADMIN_EMAIL`, password dari `ADMIN_PASSWORD`)

Seeder mengisi data katalog contoh dan satu akun admin.

## Test

```bash
scripts/run.sh api test    # test API (SQLite in-memory)
scripts/run.sh web test    # test komponen web (Vitest)
scripts/run.sh web e2e     # test UI di browser (Playwright)
scripts/check.sh           # semua pemeriksaan sebelum review
```

## Deploy

- Branch `main` = staging, branch `production` = rilis.
- Daftar variabel env, alamat, dan langkah manual (Turnstile, bucket foto, akun admin): [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- Nilai secret tidak pernah disimpan di repo.

## Dokumen lain

- [docs/KEPUTUSAN.md](docs/KEPUTUSAN.md): keputusan project (topologi, warna, versi).
- [docs/kit/KIT-GUIDE.md](docs/kit/KIT-GUIDE.md): panduan kerja Lean Vibe Kit (kata pemicu, uji lokal, rilis).
- [docs/kit/DESAIN.md](docs/kit/DESAIN.md): prinsip tampilan.
