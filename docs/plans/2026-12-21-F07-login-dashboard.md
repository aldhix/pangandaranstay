# F07 Login/logout admin + dashboard — plan

Estimasi: Claude ±60 menit · Anda ±15 menit · kuota sedang · jalur fitur
Pengerjaan: sesi utama (≤ ±60 menit) · PRD: §2, §4.2 Autentikasi + Dashboard, §6.1
UI disetujui: 7d0d4a5

## Layar
- `/admin/login`: kartu tengah — logo, Email, Password, tombol "Masuk", pesan error di bawah tombol.
- `/admin`: layout admin (navbar + menu akun: Tema, Logout; sidebar ciut/drawer HP, menu Dashboard) + 4 kartu angka (Menunggu tinjauan ditonjolkan · Terbit · Draft · Ditolak) + 5 pengajuan terbaru (nama, kawasan, tanggal) / "Belum ada pengajuan".

## Kriteria terima
- ☐ Buka `/admin` belum login → diarahkan ke `/admin/login`; login benar → dashboard.
- ☐ Email/password salah → pesan "Email atau password salah." di bawah tombol; tombol nonaktif + spinner saat mengirim.
- ☐ Dashboard menampilkan jumlah per status + 5 pengajuan pending terbaru, sesuai data.
- ☐ Logout → token dicabut, kembali ke login; token kedaluwarsa (7 hari) / 401 → otomatis ke login.
- ☐ Akun admin dibuat seeder dari `ADMIN_EMAIL` + `ADMIN_PASSWORD`; tidak ada registrasi.

## Contoh kasus
- Bila seeder dijalankan dua kali, maka akun admin tetap satu dan password tidak berubah (tidak menimpa).
- Bila `ADMIN_EMAIL`/`ADMIN_PASSWORD` kosong, maka seeder melewati pembuatan admin + pesan peringatan.
- Bila login gagal 5× per menit dari IP+email sama, maka 429 "Terlalu banyak percobaan, coba lagi sebentar."

## Kasus uji
- Tanpa token `GET /api/admin/dashboard` → 401; token dicabut setelah logout → 401; token > 7 hari → 401.
- Login isian kosong → 422; salah password → 422 pesan sama dengan email tak terdaftar.
- Seeder dua kali → 1 user; klik "Masuk" dua kali cepat → 1 permintaan.

## Test UI (Playwright, mock = JSON kontrak; ditulis di 4c)
- Alur utama: `/admin` → login → dashboard tampil (screenshot HP).
- Login salah → pesan error tampil, hilang saat isian diubah.
- Dashboard: skeleton saat memuat; "Belum ada pengajuan" bila `recent` kosong; Logout → halaman login.

## Task
1. sesi utama (4a): `layouts/LayoutAdmin.tsx`, `pages/admin/Login.tsx`, `pages/admin/Dashboard.tsx`, `api/admin.ts` + data tiruan `mocks/admin.ts`, route di `App.tsx`, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. sesi utama (4c): `AdminSeeder`, `AuthController` (login/logout, throttle, token 7 hari), `DashboardController` + Feature test; `.env.example` + `docs/DEPLOYMENT.md`.
4. sesi utama (4c): sambung `api/admin.ts` (token di `localStorage`, 401 → login), hapus mock, test + `e2e/admin.spec.ts`.

## Kontrak API
`POST /api/admin/login` · throttle 5/menit per IP+email · body `{ "email": "a@b.id", "password": "…" }`
200 `{ "token": "1|abc…", "expires_at": "2026-12-28T02:00:00Z" }` (token 7 hari; web simpan di `localStorage.admin_token`)
422 `{ "message": "Email atau password salah.", "errors": { "email": ["Email atau password salah."] } }` (juga email tak terdaftar)
422 kosong `{ "message": "Isi email dan password.", "errors": { "email": ["Isi email dan password."] } }`
429 `{ "message": "Terlalu banyak percobaan. Coba lagi sebentar." }`
`POST /api/admin/logout` · Bearer · 204 (token dicabut)
`GET /api/admin/dashboard` · Bearer · 200 `{ "data": { "counts": [ { "status": "pending", "label": "Menunggu tinjauan", "total": 3 }, { "status": "published", "label": "Terbit", "total": 24 }, { "status": "draft", "label": "Draft", "total": 2 }, { "status": "rejected", "label": "Ditolak", "total": 1 } ], "recent": [ { "id": 31, "name": "Homestay Pondok Bambu", "location": "Batu Karas", "submitted_at": "2026-12-21T02:15:00Z" } ] } }`
`counts` selalu 4, urutan tetap; `recent` = maks. 5 pending terbaru (`created_at` menurun).
401 (semua endpoint Bearer) `{ "message": "Unauthenticated." }` → web hapus token + ke `/admin/login`.

## Catatan review (SARAN, belum dikerjakan)
- Drawer HP: belum kunci fokus (Tab bisa keluar drawer); Escape + fokus awal/kembali sudah. Jadikan komponen drawer bersama dengan PanelFilter saat menu admin bertambah.
- Token di `localStorage`: tambah CSP `script-src 'self'` di `public/_headers` (Cloudflare Pages) di fitur berikutnya.
