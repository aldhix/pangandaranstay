# Deployment

Diisi Claude per project. Owner yang menjalankan; Claude tidak pernah deploy.

Satu-satunya catatan deploy per aplikasi (platform + URL). Staging = push branch staging, production = push `production`.

| Aplikasi | Platform | URL staging | URL production |
|---|---|---|---|
| _(contoh)_ web | Cloudflare Pages | `https://main.<project>.pages.dev` | `https://domainanda.com` |

## Alamat dan variabel

Topologi web + API (A satu domain / B dua layanan): dicatat di `docs/KEPUTUSAN.md`.

Satu-satunya daftar variabel project. Setiap variabel baru: tambah di `.env.example` app + satu baris di sini.

| Variabel | App | Secret? | Diisi di (staging/production) | Staging | Production |
|---|---|---|---|---|---|
| _(contoh)_ `VITE_API_URL` | web | tidak (publik) | Cloudflare Pages → Variables | `https://staging-api…` | `https://api…` |
| _(contoh)_ `CORS_ALLOWED_ORIGINS` | api | tidak | Laravel Cloud → Environment variables | `https://main.<project>.pages.dev` | `https://domainanda.com` |
| _(contoh)_ `DB_PASSWORD` | api | **ya** | Laravel Cloud (otomatis) | _(jangan ditulis)_ | _(jangan ditulis)_ |

Lokal: `.env` di folder app, dibuat owner sekali: `cp .env.example .env` (lalu isi nilainya). Nilai secret tidak pernah ditulis di sini atau di repo.

## Langkah manual (bila ada)

Tulis hanya langkah yang tidak otomatis, mis. migrasi database sekali jalan.
Format: langkah bernomor, perintah siap salin, hasil yang benar.

Setup staging: lihat `docs/kit/STAGING.md`.
