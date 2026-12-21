# Deployment

Diisi Claude per project. Owner yang menjalankan; Claude tidak pernah deploy.

Satu-satunya catatan deploy per aplikasi (platform + URL). Staging = push branch staging, production = push `production`.

| Aplikasi | Platform | URL staging | URL production |
|---|---|---|---|
| web (`apps/web`) | Cloudflare Pages | _(diisi saat setup staging)_ | _(diisi saat rilis)_ |
| api (`apps/api`) | Laravel Cloud | _(diisi saat setup staging)_ | _(diisi saat rilis)_ |

## Alamat dan variabel

Topologi web + API (A satu domain / B dua layanan): dicatat di `docs/KEPUTUSAN.md`.

Satu-satunya daftar variabel project. Setiap variabel baru: tambah di `.env.example` app + satu baris di sini.

| Variabel | App | Secret? | Diisi di (staging/production) | Staging | Production |
|---|---|---|---|---|---|
| `VITE_API_URL` | web | tidak (publik) | Cloudflare Pages → Variables (dipakai saat build **dan** runtime Pages Function `functions/`) | URL API staging | URL API production |
| `VITE_TURNSTILE_SITE_KEY` | web | tidak (publik) | Cloudflare Pages → Variables (saat build) | site key Turnstile staging (uji: `1x00000000000000000000AA`) | site key Turnstile production |
| `VITE_ADMIN_WHATSAPP` | web | tidak (publik) | Cloudflare Pages → Variables (saat build) | nomor WA admin (uji) | nomor WA admin asli |
| `CORS_ALLOWED_ORIGINS` | api | tidak | Laravel Cloud → Environment variables | URL web staging | URL web production |
| `TURNSTILE_SECRET_KEY` | api | **ya** | Laravel Cloud → Environment variables | kunci uji `1x0000000000000000000000000000000AA` (selalu lolos) atau secret widget staging | secret widget production (dashboard Cloudflare) |
| `SUBMISSIONS_DISK` | api | tidak | Laravel Cloud → Environment variables | nama disk bucket privat (lihat langkah F05) | nama disk bucket privat |
| `ADMIN_EMAIL` | api | tidak | Laravel Cloud → Environment variables | email admin staging | email admin production |
| `ADMIN_PASSWORD` | api | **ya** | Laravel Cloud → Environment variables | password kuat (≥ 12 karakter) | password kuat lain (beda dari staging) |
| `PHOTOS_PUBLIC_DISK` | api | tidak | Laravel Cloud → Environment variables | nama disk bucket publik (lihat langkah F06) | nama disk bucket publik |
| `APP_KEY` | api | **ya** | Laravel Cloud | _(jangan ditulis)_ | _(jangan ditulis)_ |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | api | **ya** (password) | Laravel Cloud (database terpasang) | _(jangan ditulis)_ | _(jangan ditulis)_ |

Sumber Turnstile (widget eksplisit + kunci uji): https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/ dan https://developers.cloudflare.com/turnstile/troubleshooting/testing/ . Kunci uji web `1x00000000000000000000AA` (selalu lulus) harus dipasangkan dengan secret uji api `1x0000000000000000000000000000000AA`.

Lokal: `.env` di folder app, dibuat owner sekali: `cp .env.example .env` (lalu isi nilainya). Nilai secret tidak pernah ditulis di sini atau di repo.

## Langkah manual (bila ada)

Tulis hanya langkah yang tidak otomatis, mis. migrasi database sekali jalan.
Format: langkah bernomor, perintah siap salin, hasil yang benar.

### SEO (F04): cek setelah deploy web
Pages Function `apps/web/functions/` (meta detail, `/sitemap.xml`, `/robots.txt`) hanya jalan di Cloudflare, tidak di `scripts/dev.sh`. Folder `functions/` harus di root project Pages (`apps/web`), bukan di `dist`.
Sumber: https://developers.cloudflare.com/pages/functions/get-started/ · https://developers.cloudflare.com/pages/functions/bindings/#environment-variables
1. `curl -s https://<domain-web>/penginapan/<slug> | grep og:title` → muncul `og:title` berisi nama penginapan.
2. `curl -s https://<domain-web>/sitemap.xml | head` → daftar `<url>` beranda + detail.
3. Opsional: tempel link detail di WhatsApp → preview berisi nama + foto.

### Turnstile (F05): verifikasi anti-spam form daftar
API memverifikasi token ke `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` (form: `secret`, `response`, `remoteip`; jawaban JSON `success`). Tanpa secret, semua pengajuan ditolak. Kunci uji (bukan untuk production): secret `1x0000000000000000000000000000000AA` selalu lolos, `2x0000000000000000000000000000000AA` selalu gagal; sitekey uji `1x00000000000000000000AA`.
Sumber: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ · https://developers.cloudflare.com/turnstile/troubleshooting/testing/

Setup staging: lihat `docs/kit/STAGING.md`.

### Foto pengajuan (F05): sebelum staging dipakai sungguhan
Disk lokal Laravel Cloud tidak permanen (hilang saat deploy, beda tiap replika). Sumber: https://laravel.com/cloud/docs/environments.md · https://laravel.com/cloud/docs/resources/object-storage.md
1. Laravel Cloud → environment → kanvas infrastruktur → **Add bucket** → tipe *Laravel Object Storage*, visibilitas **private**, isi *disk name* (mis. `submissions`) → redeploy.
2. Isi `SUBMISSIONS_DISK` = disk name tadi. Paket `league/flysystem-aws-s3-v3` sudah terpasang (F06).
3. Batas upload PHP (`upload_max_filesize` ≥ 5M, `post_max_size` ≥ ±100M, `max_file_uploads` ≥ 18; foto sudah diperkecil di browser ±300 KB) tidak tercantum di dokumentasi Laravel Cloud → tanyakan support (https://laravel.com/cloud/docs/support.md), lalu uji 1 pengajuan dengan 18 foto asli di staging.
4. IP asli pengguna (throttle 5/menit + Turnstile) tidak tercantum di dokumentasi (https://laravel.com/cloud/docs/network.md) → di staging kirim 6 pengajuan dari 2 HP berbeda; bila HP kedua ikut kena 429, minta Claude mengatur trusted proxies.

### Foto terbit (F06): bucket publik
Foto penginapan `published` dipindah otomatis ke disk publik; status lain → kembali ke disk privat (path sama). Sumber: https://laravel.com/cloud/docs/resources/object-storage.md
1. Laravel Cloud → environment → kanvas infrastruktur → **Add bucket** → tipe *Laravel Object Storage*, visibilitas **public**, *disk name* mis. `photos` → redeploy. URL publik diisi otomatis oleh Laravel Cloud.
2. Jangan jadikan bucket publik ini *default disk*. Isi `PHOTOS_PUBLIC_DISK` = disk name tadi.
3. Dokumentasi tidak menegaskan 2 bucket per environment → setelah redeploy, uji di staging: kirim 1 pengajuan, terbitkan (F08), buka foto di halaman detail; lalu tarik ke draft → link foto lama harus 404 (masih tampil → tunggu beberapa menit, bisa cache CDN). Gagal terbit dengan galat `NotImplemented` → minta Claude: config disk jangan berisi `visibility: public`.

### Akun admin (F07): sekali per lingkungan
1. Isi `ADMIN_EMAIL` + `ADMIN_PASSWORD` di Environment variables, lalu deploy ulang.
2. Tab **Commands** environment → **Open console** → `php artisan db:seed --class=AdminSeeder --force`. Benar: tanpa pesan peringatan; login di `<URL web>/admin` berhasil.
3. Seeder tidak menimpa akun yang sudah ada (ganti password menyusul di fitur Kelola).
Sumber: https://laravel.com/cloud/docs/environments
4. Hapus token kedaluwarsa tiap hari: klik App cluster di kanvas → nyalakan **Scheduler** → simpan + deploy ulang.
Sumber: https://laravel.com/cloud/docs/scheduled-tasks
