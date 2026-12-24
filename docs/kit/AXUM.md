# Standar API Axum (Rust)

Dibaca hanya bila `PROJECT.yaml` memuat `framework: axum`. Aturan umum (hak akses, balapan, Kontrak API) tetap di `.claude/agents/backend.md`; di sini hanya yang khusus Rust.

Bawaan: Axum 0.8 + sqlx 0.9 + PostgreSQL, deploy ke Laravel Cloud (`docs/kit/STAGING.md`).

## 1. F00: pasang kerangka

1. `cp -R .kit/templates/axum apps/api`, isi nama database di `.env.example`.
2. Daftarkan app di `PROJECT.yaml` (salin blok `axum-api` dari `.kit/templates/PROJECT.example.yaml`). `package.name` di `Cargo.toml` = nama program di Laravel Cloud; ganti nama → ganti juga `default-run` dan `use api::…`.
3. `scripts/run.sh api test` → 3 test lulus. `Cargo.lock` yang terbentuk **ikut di-commit**.

Owner minta MySQL: fitur sqlx `postgres` → `mysql`, `PgPool`/`PgPoolOptions` → `MySqlPool`/`MySqlPoolOptions`, tanda `$1, $2` di SQL → `?`, alamat test → `mysql://root@127.0.0.1:3307/test_bersamaan`, `depends_on: [mysql]`.

## 2. Susunan file

| File | Isi |
|---|---|
| `src/config.rs` | Satu-satunya tempat membaca env |
| `src/error.rs` | `AppError` (semua error jadi JSON sesuai kontrak) + `AppJson`, `AppQuery`, `AppPath` |
| `src/lib.rs` | `app()`: daftar route dan lapisan (CORS, log) |
| `src/<fitur>.rs` | Satu fitur: route + handler, tipe request/response, validasi, query. > ±200 baris → folder `src/<fitur>/` (`mod.rs`, `service.rs`) |
| `src/auth.rs` | Extractor pengguna login dan peran, dipakai semua fitur |
| `src/bin/migrate.rs`, `src/bin/seed.rs` | Program kecil: migrasi dan data contoh |
| `migrations/<YYYYMMDDHHMMSS>_<nama>.up.sql` + `.down.sql` | Migrasi, selalu berpasangan |
| `tests/<fitur>.rs` | Test lewat `app()` |

## 3. Aturan kode

- **Tanpa panik**: `unwrap`, `expect`, `panic!`, dan `unsafe` ditolak clippy (kecuali di test). Handler mengembalikan `Result<_, AppError>` dan memakai `?`.
- **Extractor**: pakai `AppJson`/`AppQuery`/`AppPath`, bukan bawaan axum (membalas teks biasa, bukan JSON).
- **403 sebelum 422**: login dan peran = extractor (`FromRequestParts`) yang ditulis **sebelum** `AppJson` di parameter handler. Data induk (404) dicek sebelum validasi.
- **Validasi**: field wajib di struct request = `Option<T>`, lalu dicek satu fungsi yang mengumpulkan semua pesan ke `AppError::Validation`. Field wajib bertipe langsung (`String`) membuat isian kosong jadi 400, bukan 422.
- **Query**: `sqlx::query_as::<_, T>("…").bind(…)`. Nilai dari pengguna selalu lewat `bind` (`$1`, `$2`). Nama kolom untuk `sort` dipilih dengan `match` ke teks tetap. `AssertSqlSafe` dan `QueryBuilder::push` tidak pernah menerima masukan pengguna. Macro `query!` tidak dipakai (butuh database saat build di server).
- **Tipe PostgreSQL**: id = `BIGINT GENERATED ALWAYS AS IDENTITY` ↔ `i64` (PostgreSQL tidak punya angka tanpa tanda, jadi bukan `u64`); waktu = `TIMESTAMPTZ`; status = `TEXT` + `CHECK`.
- **Data ganda**: unique index; pelanggarannya otomatis jadi 409 lewat `AppError`. Pesan khusus → tangkap `is_unique_violation()` di fitur itu.
- **Baca lalu ubah**: `db.begin()` + `SELECT … FOR UPDATE`, semua query lewat `&mut *tx`, lalu `tx.commit()`. Lupa `commit` = perubahan dibatalkan.
- **Status/jenis** = `enum` (`serde` + `sqlx::Type`), bukan teks berulang. `match` tanpa cabang `_` agar status baru ketahuan saat build.
- **Kerja berat** (hash password `argon2`, olah gambar) → `tokio::task::spawn_blocking`. Kunci `std::sync::Mutex` tidak ditahan melewati `.await`.
- **Struct dari database tidak langsung dikirim** bila memuat field rahasia (mis. `password_hash`); buat struct response sesuai kontrak.
- **Crate baru** hanya bila disebut plan. Pilih yang memakai `rustls`, bukan OpenSSL (server build tidak bisa memasang paket sistem).

## 4. Migrasi dan data contoh

- Satu file migrasi = satu tujuan. File yang sudah di staging **tidak diubah** (sqlx menolak); buat file baru.
- Lokal: `scripts/run.sh api migrate`. Server: deploy command `migrate`.
- `src/bin/seed.rs`: `INSERT … ON CONFLICT DO NOTHING`, jadi aman dijalankan ulang dan tidak menimpa. Hanya lokal dan staging, tidak pernah di deploy command production.

## 5. Test

- `#[sqlx::test]` memberi tiap test database kosong yang sudah dimigrasi, di **PostgreSQL sungguhan** (tidak ada SQLite). Jadi database test **wajib menyala**: perintah `docker run … test-postgres` ada di `KIT-GUIDE.md`, bagian "Database untuk test bersamaan".
- Alamat database test ditulis di `commands.test` `PROJECT.yaml`, bukan `.env`.
- Pesan `Connection refused` saat test = database test belum menyala: tulis `belum teruji` di laporan dan minta owner menyalakannya. Jangan mengganti atau melewati test.
- Test bersamaan: dua transaksi dari pool yang sama dengan urutan langkah diatur.
- Waktu: fungsi menerima `now` sebagai parameter, jadi test bisa mengisinya sendiri.

## 6. Waktu dan ruang

Build pertama beberapa menit (mengunduh dan menyusun semua crate), berikutnya hitungan detik. Folder `target/` bisa beberapa GB; hapus dengan `cargo clean` di folder app bila disk penuh (aman, dibuat ulang).
