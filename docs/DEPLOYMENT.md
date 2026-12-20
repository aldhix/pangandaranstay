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
| `CORS_ALLOWED_ORIGINS` | api | tidak | Laravel Cloud → Environment variables | URL web staging | URL web production |
| `APP_KEY` | api | **ya** | Laravel Cloud | _(jangan ditulis)_ | _(jangan ditulis)_ |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | api | **ya** (password) | Laravel Cloud (database terpasang) | _(jangan ditulis)_ | _(jangan ditulis)_ |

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

Setup staging: lihat `docs/kit/STAGING.md`.
