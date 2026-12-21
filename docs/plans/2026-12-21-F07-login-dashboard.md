# F07 Login/logout admin + dashboard — plan

Estimasi: Claude ±60 menit · Anda ±15 menit · kuota sedang · jalur fitur
Pengerjaan: sesi utama (≤ ±60 menit) · PRD: §2, §4.2 Autentikasi + Dashboard, §6.1
UI disetujui: -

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
3. sesi utama (4c): `AdminSeeder`, `AuthController` (login/logout/me, throttle, token 7 hari), `DashboardController` + Feature test; `.env.example` + `docs/DEPLOYMENT.md`.
4. sesi utama (4c): sambung `api/admin.ts` (token di `localStorage`, 401 → login), hapus mock, test + `e2e/admin.spec.ts`.

## Kontrak API (ditulis setelah UI disetujui)
