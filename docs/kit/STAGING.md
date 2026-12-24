# Setup staging (sekali per project)

Tujuan: push ke `main` otomatis deploy ke staging (uji online); push ke `production` deploy ke production.
Dibaca hanya saat setup. Claude memandu; owner yang klik dan menjalankan perintah.

**Estimasi:** 15–30 menit per platform.

## Aturan staging

- Data terpisah dari production (database, Firestore, bucket).
- Secret/variabel terpisah. Isi di dashboard platform, bukan di repo.
- Nama branch harus sama dengan `staging_branch` di `PROJECT.yaml`.

## Langkah 0 — Web dan API: satu alamat atau dua? (diputuskan di F00)

Hanya untuk project dengan web (mis. React) dan API (mis. Laravel) terpisah. Claude bertanya **sekali** saat F00 (setup project):

| Pilihan | Artinya | Cocok bila |
|---|---|---|
| **A. Satu domain** | Web dan API di satu server (VPS + Nginx), mis. `domain.com` dan `domain.com/api`. Tidak perlu `VITE_API_URL` dan CORS. | Punya VPS sendiri |
| **B. Dua layanan** | Web di Cloudflare Pages, API di Laravel Cloud/Cloud Run. Alamat API diisi di dashboard Pages. | Memakai platform di Langkah 2 |

Rekomendasi: **B** bila memakai platform di Langkah 2; **A** bila punya VPS sendiri.

Setelah owner memilih, Claude langsung (masih di F00):
1. Kode web membaca alamat API dari `VITE_API_URL` di satu file `src/config.js`. Kosong = lokal (proxy dev server).
2. Pilihan B: API membaca daftar alamat web yang diizinkan (CORS) dari env `CORS_ALLOWED_ORIGINS` di `config/cors.php` (Axum: `src/config.rs`, sudah ada di kerangka).
3. Membuat `.env.example` di tiap app (nama variabel saja, tanpa secret).
4. Halaman React tidak 404 saat di-refresh (*SPA fallback*): Cloudflare Pages otomatis (selama tidak ada `404.html`); Nginx: `try_files $uri $uri/ /index.html;`.
5. Mengisi tabel variabel `docs/DEPLOYMENT.md` dan menulis 1 baris pilihan A/B di `docs/KEPUTUSAN.md` (satu-satunya tempat).

Hasil yang benar: owner tahu di mana alamat API ditulis untuk staging dan production, sebelum fitur lain dibuat.

## Langkah 1 — Branch (tidak perlu dibuat manual)

Pola branch: `KIT-GUIDE.md` bagian 1 "Alur branch". `production` dibuat otomatis saat `rilis` pertama.

## Langkah 2 — Hubungkan platform

Kerjakan hanya platform yang dipakai project.

### Laravel Cloud (Laravel API)

1. Buka aplikasi di dashboard Laravel Cloud.
2. Di environment production, klik **…** di sebelah tombol **Deploy** → **Replicate**.
3. Isi nama `staging`. Pilih branch Git `main`. (Environment production memakai branch `production`.)
4. Periksa **Replication options**: database dan cache **baru** (jangan berbagi dengan production).
5. Buka **Settings → Deployments** environment staging. Pastikan **Push to deploy** aktif.
6. Isi variabel staging di **Environment variables** (mis. `APP_ENV=staging`).
7. Klik **Deploy**.

Hasil yang benar: deployment sukses dan staging punya alamat `….laravel.cloud` sendiri.

Rujukan: [Environments](https://laravel.com/cloud/docs/environments) · [Deployments](https://laravel.com/cloud/docs/deployments)

### Laravel Cloud (Axum API)

Laravel Cloud menjalankan Axum langsung, tanpa Dockerfile. API Axum = satu aplikasi sendiri di Laravel Cloud, walau repo-nya sama dengan web.

1. Pastikan `Cargo.lock` sudah di-commit.
2. Di dashboard Laravel Cloud, buat aplikasi baru → pilih repo project.
3. Pilih folder aplikasi API (sesuai `path` di `PROJECT.yaml`, mis. `apps/api`). Tidak muncul di daftar → pilih folder itu lewat pilihan *custom directory*.
4. Pilih branch `main` untuk environment staging. (Environment production: branch `production`.)
5. Cek perintah yang terisi otomatis: build `cargo build --release`, start `api` (= `default-run` di `Cargo.toml`).
6. Isi **Deploy commands**: `migrate`.
7. Tambahkan database: **Add database** → *Laravel Serverless Postgres*, versi **17** (sama dengan database test kit; bawaan dashboard lebih baru). `DATABASE_URL` terisi otomatis. Staging dan production: database **berbeda**.
8. Isi variabel `CORS_ALLOWED_ORIGINS` (alamat web staging) bila topologi B. Jangan mengisi `HOST` dan `PORT`.
9. Arahkan health check (startup dan readiness) ke `/up`.
10. Klik **Deploy**. Build pertama beberapa menit (batas Laravel Cloud 15 menit).

Hasil yang benar: `https://<alamat-staging>/up` menampilkan `OK`.

Rujukan: [Rust deploy guide](https://laravel.com/cloud/docs/deploy-guides/rust) · [Monorepos](https://laravel.com/cloud/docs/monorepos) · [Postgres](https://laravel.com/cloud/docs/resources/databases/postgres)

### Google Cloud Run (Hono API)

1. Buka **Cloud Run** di Google Cloud console.
2. Klik **Connect repository** → **Cloud Build**.
3. Pilih repository → **Next**.
4. **Branch:** isi `^main$`. (Service production: `^production$`.)
5. **Build Type:** pilih *Dockerfile* (isi path Dockerfile) atau *Buildpacks* (isi folder aplikasi, sesuai `path` di `PROJECT.yaml`).
6. Klik **Save**.
7. Nama service: `<nama-service>-staging`. Isi variabel staging (mis. ID database Firestore staging).
8. Klik **Create**.

Hasil yang benar: service `…-staging` muncul dengan URL sendiri, dan build pertama sukses.

Rujukan: [Continuous deployment from Git](https://docs.cloud.google.com/run/docs/continuous-deployment)

### Cloudflare Pages (React Vite)

Pages otomatis membuat *preview deployment* untuk setiap branch selain production branch.

1. Buka **Workers & Pages** → project → **Settings** → **Build** → **Branch control**. Ubah **Production branch** menjadi `production`.
2. Push ke `main` sekali. Di **Deployments**, pastikan ada preview deployment branch `main`.
3. Alamat staging: `https://main.<nama-project>.pages.dev`.
4. Opsional, domain sendiri (mis. `staging.domainanda.com`):
   1. **Custom domains** → **Set up a custom domain** → isi domain → **Activate domain**.
   2. Di **DNS**, ubah target CNAME `staging` dari `<nama-project>.pages.dev` menjadi `main.<nama-project>.pages.dev`.
   3. Record DNS harus *proxied* (awan oranye).
5. Isi variabel untuk lingkungan **Preview** di **Settings → Variables and Secrets** (mis. `VITE_API_URL` = URL API staging). Variabel `VITE_` dibaca saat build: setelah diubah, jalankan ulang deploy.

Hasil yang benar: alamat staging menampilkan versi dari branch `main`.

Rujukan: [Branch deployment controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/) · [Preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/) · [Custom branch aliases](https://developers.cloudflare.com/pages/how-to/custom-branch-aliases/)

## Langkah 3 — Catat di `docs/DEPLOYMENT.md`

Isi tabel aplikasi (platform, URL staging, URL production). Claude bisa mengisinya.

## Langkah 4 — Uji alur

Ikuti `KIT-GUIDE.md` bagian 5 "Alur rilis" (`ke staging` → push → buka URL staging).

Hasil yang benar: perubahan tampil di staging, production tidak berubah.
