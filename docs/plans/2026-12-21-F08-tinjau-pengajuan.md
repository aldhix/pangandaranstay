# F08 Daftar penginapan admin + tinjau pengajuan — plan

Estimasi: Claude ±100 menit · Anda ±20 menit · kuota berat · jalur fitur · PRD §4.2, §6.4–6.5, §7
Pengerjaan: subagen `frontend` (4a), `backend` + `frontend` paralel (4c) · UI disetujui: f1c1ed6

## Layar
- `/admin/penginapan`: tab status (Menunggu [bawaan] · Terbit · Draft · Ditolak · Semua), cari, filter kategori/kawasan, tabel, pagination.
- `/admin/penginapan/:id`: info, kontak (WA), Maps, foto privat, fasilitas, tipe kamar + 3 tarif, alasan tolak, "Belum lengkap: …", aksi.

## Kriteria terima
- ☐ Daftar membuka tab Menunggu; cari, filter, tab, pagination bekerja bersamaan (di API).
- ☐ Tinjau menampilkan semua data termasuk foto privat dan kontak.
- ☐ Publikasikan → Terbit + tampil di katalog; nonaktif + "Belum lengkap" bila syarat §7 kurang.
- ☐ Tolak (alasan opsional) → Ditolak; Tarik/Pindah ke draft (konfirmasi) → Draft; keduanya hilang dari katalog.
- ☐ Kartu + pengajuan terbaru di dashboard bisa diklik.

## Contoh kasus · Kasus uji
- Tanpa Maps → Publikasikan nonaktif, API 422. Terbit → draft: foto ke privat, `/penginapan/:slug` 404. Ditolak → draft: alasan tetap.
- 401 tanpa token; aksi tak sesuai status → 409; id tak ada → 404; klik ganda → 1 permintaan; foto bertanda tangan rusak → 403.

## Status × tombol
| Status | Label | Utama | Kedua |
|---|---|---|---|
| pending | Menunggu tinjauan | Publikasikan | Tolak |
| published | Terbit | - | Tarik ke draft |
| draft | Draft | Publikasikan | - |
| rejected | Ditolak | - | Pindah ke draft |

Test UI: `e2e/tinjau.spec.ts` (alur publish, tolak, belum lengkap, skeleton + kosong).

## Catatan review (SARAN, belum dikerjakan)
- Ubah status dalam transaksi + observer pindah foto: commit gagal setelah foto pindah → foto tak sesuai status (aksi ulang memulihkan).
- F11: syarat terbit "setiap tipe kamar lengkap" (PRD §7), bukan minimal 1 — tanya owner.
- Pecah `Tinjau.tsx`/`Penginapan.tsx` ke `components/` saat disentuh. Staging: URL foto admin harus `https://`.

## Kontrak API
Prefix `/api/admin`, Bearer Sanctum (kecuali foto); 401 `{ "message": "Unauthenticated." }`.
`GET /accommodations` · `status` (`pending|published|draft|rejected|all`, bawaan pending), `search` (≤ 100), `category`/`location` (id), `page`; 15/hal, `created_at` menurun.
200 `{ "data": [ { "id": 31, "name": "Homestay Pondok Bambu", "slug": "homestay-pondok-bambu", "status": "pending", "status_label": "Menunggu tinjauan", "category": { "id": 3, "name": "Homestay" }, "location": { "id": 2, "name": "Batu Karas" }, "submitted_at": "2026-12-21T02:15:00Z", "published_at": null } ], "meta": { "current_page": 1, "last_page": 1, "per_page": 15, "total": 5 } }`
422 `{ "message": "Status tidak dikenal.", "errors": { "status": ["Status tidak dikenal."] } }`
`GET /accommodations/{id}` · 200 `{ "data": { …item, "description": "…", "address": "…", "maps_url": null, "contact_name": "Pak Ujang", "whatsapp_number": "6281234567890", "facilities": [ { "key": "wifi", "label": "Wi-Fi" } ], "images": [ "<url>" ], "room_types": [ { "id": 7, "name": "Kamar Deluxe", "capacity": 2, "facilities": [], "images": [], "prices": { "weekday": 350000, "weekend": 450000, "holiday": 550000 } } ], "rejection_reason": null, "missing": [ "Tautan Google Maps" ] } }` · 404 `{ "message": "Penginapan tidak ditemukan." }`
`<url>`: published = URL publik; lainnya = bertanda tangan 60 menit `GET /api/admin/photos/{accommodation|room}/{id}/{n}` (`signed`, rusak → 403).
`missing` urut: Nama · Kategori · Kawasan · Deskripsi · Alamat · Nomor WhatsApp · Tautan Google Maps · Minimal 1 foto penginapan · Minimal 1 tipe kamar lengkap (kapasitas + 3 tarif).
`POST /accommodations/{id}/publish` (pending/draft) · `/reject` `{ "reason": "…" | null }` (≤ 500, pending) · `/draft` (published/rejected) → 200 detail terbaru.
409 `{ "message": "Status penginapan sudah berubah. Muat ulang halaman." }` (sebelum validasi)
422 `{ "message": "Belum lengkap: Tautan Google Maps", "errors": { "missing": ["Tautan Google Maps"] } }` · `{ "message": "Alasan maksimal 500 karakter.", "errors": { "reason": ["Alasan maksimal 500 karakter."] } }`
500 `{ "message": "Foto gagal dipindahkan, coba lagi." }` (status tetap)
