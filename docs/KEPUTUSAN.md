# Keputusan project
- Topologi B: web di Cloudflare Pages, API di Laravel Cloud (domain terpisah, CORS `CORS_ALLOWED_ORIGINS`, auth admin token Bearer Sanctum).
- Warna aksen: teal (`#0f766e` terang, `#2dd4bf` gelap).
- Pengguna utama: wisatawan di HP → halaman publik mobile-first; dashboard admin cukup nyaman di desktop.
- Test API memakai SQLite in-memory; query khusus MySQL dicek saat UAT lokal di MySQL.
- Versi: Laravel 13, React 19, Vite 8, Tailwind v4 (terpasang di F00).
