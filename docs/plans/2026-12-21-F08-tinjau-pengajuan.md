# F08 Daftar penginapan admin + tinjau pengajuan — plan

Estimasi: Claude ±100 menit · Anda ±20 menit · kuota berat · jalur fitur
Pengerjaan: fitur besar (web + api) → subagen `frontend` (4a), `backend` + `frontend` paralel (4c) · PRD: §4.2 Pengelolaan penginapan, §6.4–6.5, §7
UI disetujui: f1c1ed6

## Layar
- `/admin/penginapan`: tab status (Menunggu tinjauan [bawaan] · Terbit · Draft · Ditolak · Semua) + cari nama + filter kategori/kawasan + tabel (nama, kategori, kawasan, status, tanggal) + pagination; menu sidebar "Penginapan".
- `/admin/penginapan/:id`: status + tanggal, info, kontak (nama, WA bisa diklik), Maps, foto (privat via API admin), fasilitas, tipe kamar + 3 tarif, alasan tolak; aksi di bawah; "Belum lengkap: …" bila syarat terbit kurang.

## Kriteria terima
- ☐ Daftar membuka tab "Menunggu tinjauan"; cari, filter, tab, dan pagination bekerja bersamaan (dijalankan di API).
- ☐ Halaman tinjau menampilkan semua data pengajuan termasuk foto privat dan kontak.
- ☐ Publikasikan → status Terbit, tampil di katalog publik; nonaktif + daftar "Belum lengkap" bila syarat §7 kurang.
- ☐ Tolak (alasan opsional) → Ditolak; Tarik/Pindah ke draft (konfirmasi) → Draft; keduanya hilang dari katalog publik.
- ☐ Kartu dan pengajuan terbaru di dashboard bisa diklik ke daftar/tinjau.

## Contoh kasus
- Bila pengajuan tanpa tautan Maps, maka tombol Publikasikan nonaktif + "Belum lengkap: Tautan Google Maps"; API publish → 422.
- Bila penginapan Terbit ditarik ke draft, maka fotonya pindah ke disk privat dan `/penginapan/:slug` → 404.
- Bila penginapan ditolak lalu dipindah ke draft, maka alasan tolak tetap tersimpan (internal).

## Status × tombol
| Status | Label | Tombol utama | Tombol kedua |
|---|---|---|---|
| pending | Menunggu tinjauan (kuning) | Publikasikan | Tolak |
| published | Terbit (hijau) | - | Tarik ke draft |
| draft | Draft (abu-abu) | Publikasikan | - |
| rejected | Ditolak (merah) | - | Pindah ke draft |

## Kasus uji
- Tanpa token → 401 semua endpoint; aksi tak sesuai status (mis. tolak yang Terbit) → 409; id tak ada → 404.
- Publish tidak lengkap → 422 berisi daftar kurang; publish dua kali cepat → 1 permintaan (tombol nonaktif), kedua → 409.
- Foto privat via API admin hanya dengan token; katalog publik tidak memuat draft/rejected.

## Test UI (Playwright, mock = JSON kontrak; ditulis di 4c)
- Alur utama: dashboard → daftar (tab Menunggu) → tinjau → Publikasikan → status Terbit (screenshot HP).
- Tolak dengan alasan → label Ditolak + alasan tampil; Belum lengkap → Publikasikan nonaktif.
- Daftar: skeleton saat memuat; "Belum ada penginapan." bila kosong.

## Task
1. frontend (4a): `pages/admin/Penginapan.tsx`, `pages/admin/Tinjau.tsx`, menu sidebar, tautan dashboard, `api/admin.ts` + `mocks/penginapanAdmin.ts`, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. backend (4c): `Admin\AccommodationController` (index, show, photo, publish, reject, draft), `PublishRules` (syarat §7) + Feature test.
4. frontend (4c, paralel): sambung API, hapus mock, test + `e2e/tinjau.spec.ts`.

## Kontrak API (ditulis setelah UI disetujui)
Semua endpoint: prefix `/api/admin`, Bearer Sanctum (kecuali foto bertanda tangan); 401 `{ "message": "Unauthenticated." }`.
`GET /accommodations` · query `status` (`pending|published|draft|rejected|all`, bawaan `pending`), `search` (≤ 100, nama), `category`/`location` (id), `page` (≥ 1); 15/halaman, urut `created_at` menurun.
200 `{ "data": [ { "id": 31, "name": "Homestay Pondok Bambu", "slug": "homestay-pondok-bambu", "status": "pending", "status_label": "Menunggu tinjauan", "category": { "id": 3, "name": "Homestay" }, "location": { "id": 2, "name": "Batu Karas" }, "submitted_at": "2026-12-21T02:15:00Z", "published_at": null } ], "meta": { "current_page": 1, "last_page": 1, "per_page": 15, "total": 5 } }`
422 `{ "message": "Status tidak dikenal.", "errors": { "status": ["Status tidak dikenal."] } }`
`GET /accommodations/{id}` · 200 `{ "data": { …item daftar, "description": "…", "address": "…", "maps_url": "https://maps.app.goo.gl/x" | null, "contact_name": "Pak Ujang", "whatsapp_number": "6281234567890", "facilities": [ { "key": "wifi", "label": "WiFi" } ], "images": [ "<url>" ], "room_types": [ { "id": 7, "name": "Kamar Deluxe", "capacity": 2, "facilities": [ { "key": "ac", "label": "AC" } ], "images": [ "<url>" ], "prices": { "weekday": 350000, "weekend": 450000, "holiday": 550000 } } ], "rejection_reason": null, "missing": [ "Tautan Google Maps" ] } }`
`<url>`: published = URL disk publik; lainnya = URL bertanda tangan 60 menit `GET /api/admin/photos/{accommodation|room}/{id}/{n}?expires=…&signature=…` (tanpa Bearer, middleware `signed`; tanda tangan salah → 403).
`missing` (urutan tetap): Nama · Kategori · Kawasan · Deskripsi · Alamat · Nomor WhatsApp · Tautan Google Maps · Minimal 1 foto penginapan · Minimal 1 tipe kamar lengkap (kapasitas + 3 tarif).
404 `{ "message": "Penginapan tidak ditemukan." }`
`POST /accommodations/{id}/publish` (dari pending/draft) · `POST /accommodations/{id}/reject` body `{ "reason": "…" | null }` (≤ 500; dari pending) · `POST /accommodations/{id}/draft` (dari published/rejected) → 200 = respons detail terbaru. publish isi `published_at`; draft/reject kosongkan `published_at`; reject simpan `rejection_reason`.
409 `{ "message": "Status penginapan sudah berubah. Muat ulang halaman." }` (status asal tak sesuai; dicek sebelum validasi)
422 publish `{ "message": "Belum lengkap: Tautan Google Maps", "errors": { "missing": ["Tautan Google Maps"] } }` · reject `{ "message": "Alasan maksimal 500 karakter.", "errors": { "reason": ["Alasan maksimal 500 karakter."] } }`
500 foto gagal pindah `{ "message": "Foto gagal dipindahkan, coba lagi." }` (status tetap).
