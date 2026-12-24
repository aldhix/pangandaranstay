# Keputusan project
- Topologi B: web di Cloudflare Pages, API di Laravel Cloud (domain terpisah, CORS `CORS_ALLOWED_ORIGINS`, auth admin token Bearer Sanctum).
- Warna aksen: biru ombak dari logo (`#0b6bcb` terang, `#29b6f6` gelap); logo `public/logo.svg` = favicon.
- Pengguna utama: wisatawan di HP → halaman publik mobile-first; dashboard admin cukup nyaman di desktop.
- Test API memakai SQLite in-memory; query khusus MySQL dicek saat UAT lokal di MySQL.
- Versi: Laravel 13, React 19, Vite 8, Tailwind v4 (terpasang di F00).
- MVP oke (2026-12-21): semua fitur MVP F00–F09 lulus uji; fitur `Kelola:` boleh dimulai.

## Selera owner
- Tampilan publik (pilihan owner, menang atas DESAIN.md): latar putih, tanpa garis antara navbar dan bar filter, card berbingkai + bayangan halus.
