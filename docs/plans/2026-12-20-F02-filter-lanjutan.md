# F02 Filter lanjutan katalog — plan

Estimasi: Claude ±80 menit · Anda ±15 menit · kuota sedang · jalur fitur
Pengerjaan: subagen (fitur besar, web + api): frontend 4a, lalu backend + frontend paralel 4c · PRD: §4.1 Beranda, §5
UI disetujui: b9a8b13

## Layar
- `/` Beranda: tombol "Filter (n)" di bar lengket → panel (HP: dari bawah, desktop: dari kanan): Jenis hari (Semua/Weekday/Weekend/Libur) · Harga (4 chip) · Tamu (− / +, 1–20) · Fasilitas penginapan · Fasilitas kamar · "Reset" + "Tampilkan N penginapan". Card: "Weekend Rp350.000/malam" bila jenis hari dipilih.

## Kriteria terima
- ☐ Filter harga, tamu, fasilitas, dan jenis hari bekerja bersama filter F01 (cari, kategori, kawasan, urutan); tersimpan di URL.
- ☐ Harga + tamu + fasilitas kamar harus cocok di tipe kamar yang sama.
- ☐ Jenis hari dipilih → harga card dan urutan harga memakai tarif hari itu, card diberi label harinya.
- ☐ Tombol "Filter" menampilkan jumlah filter aktif; "Tampilkan N" menampilkan jumlah hasil terkini; "Reset" mengosongkan filter panel.

## Contoh kasus
- Bila Hotel A punya Standard (2 tamu, Rp300rb) dan Family (5 tamu, Rp800rb), maka filter "4 tamu + < 300rb" tidak menampilkan Hotel A.
- Bila jenis hari Weekend dan filter harga 300–500rb, maka yang dicek tarif weekend; tanpa jenis hari, yang dicek tarif terendah dari ketiganya.

## Kasus uji
- API: fasilitas tidak dikenal → 422; `guests=0` → 422; `day_type=acak` → 422; harga + tamu tidak cocok di kamar yang sama → tidak tampil.
- Web: ubah filter cepat di panel → angka "Tampilkan N" dari respons terakhir saja.

## Test UI (Playwright, mock = JSON kontrak; ditulis di 4c)
- HP: buka panel → pilih Weekend + 1 fasilitas → "Tampilkan" → URL berubah, card berlabel "Weekend", tombol "Filter (2)" (screenshot HP).
- "Reset" di panel mengosongkan filter; hasil kosong tetap menampilkan "Reset filter".

## Task
1. frontend (4a): `components/PanelFilter.tsx`, perluas `useFilterUrl.ts` + `KartuPenginapan.tsx`, data tiruan (opsi fasilitas + harga dikirim lewat `/catalog/options` tiruan); test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. backend (4c): perluas `/api/catalog/options` + `/api/accommodations` (filter tipe kamar yang sama, harga per jenis hari, SQLite + MySQL) + Feature test.
4. frontend (4c, paralel): sambung API, hapus mock, test + `e2e/filter.spec.ts`.

## Kontrak API
`GET /api/catalog/options` · F01 + 3 kunci baru (urutan tetap seperti di bawah):
`{ "categories": [...], "locations": [...], "facilities": { "accommodation": [ { "key": "wifi", "label": "Wi-Fi" } ], "room": [ { "key": "ac", "label": "AC" } ] }, "price_ranges": [ { "key": "lt300", "label": "< 300rb", "min": null, "max": 300000 } ], "day_types": [ { "key": "weekday", "label": "Weekday" } ] }`
Isi: penginapan `wifi,parking,pool,restaurant,beach_access`; kamar `ac,tv,private_bathroom,hot_water,bed`; harga `lt300 (<300rb), 300_500, 500_1000, gt1000 (≥1jt)` (min inklusif, max eksklusif); hari `weekday,weekend,holiday (Libur)`. Satu sumber: `config/catalog.php`.

`GET /api/accommodations` · query F01 + :
| Query | Tipe | Keterangan |
|---|---|---|
| `day_type` | `weekday`\|`weekend`\|`holiday` | harga, filter harga, urutan pakai tarif ini |
| `price_range` | key `price_ranges` | dicek pada tipe kamar |
| `guests` | int 1–20 | `capacity >= guests` |
| `facilities` | key dipisah koma | kunci penginapan → `accommodations.facilities`; kunci kamar → tipe kamar |
Harga + tamu + fasilitas kamar harus cocok di **tipe kamar yang sama**; `price_from` = tarif terendah dari tipe kamar yang cocok. Respons item + `"day_type": { "key": "weekend", "label": "Weekend" }` (atau `null` tanpa `day_type`).
422 `{ "message": "Fasilitas tidak dikenal.", "errors": { "facilities": ["Fasilitas tidak dikenal."] } }`
422 `{ "message": "Jumlah tamu 1 sampai 20.", "errors": { "guests": ["Jumlah tamu 1 sampai 20."] } }`
422 `{ "message": "Jenis hari tidak valid.", "errors": { "day_type": ["Jenis hari tidak valid."] } }`
422 `{ "message": "Rentang harga tidak valid.", "errors": { "price_range": ["Rentang harga tidak valid."] } }`
Web: `hari`/`harga`/`tamu`/`fasilitas` di URL → `day_type`/`price_range`/`guests`/`facilities`. Angka "Tampilkan N" = `meta.total` dari `per_page=1`.

## Catatan review
- Data contoh lama (fasilitas `WiFi`/`AC`) tidak diperbarui seeder → lokal/staging perlu `migrate:fresh --seed` agar filter fasilitas terisi.
