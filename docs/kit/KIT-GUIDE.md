# Panduan Lean Vibe Kit

Kerangka kerja hemat kuota untuk membuat aplikasi bersama Claude Code. Ditulis untuk pemula.

Dibuat oleh [Aldhi Xar](https://aldhixar.com).

File ini diperbarui oleh `scripts/upgrade-kit.sh`; jangan diedit (catatan project tulis di `README.md` atau `docs/KEPUTUSAN.md`).

## Daftar isi

1. [Apa ini?](#1-apa-ini)
2. [Persiapan komputer (sekali)](#2-persiapan-komputer-sekali)
3. [Project baru](#3-project-baru)
4. [Project lama (adopsi)](#4-project-lama-adopsi)
5. [Kerja sehari-hari](#5-kerja-sehari-hari)
6. [Kalau ada masalah](#6-kalau-ada-masalah)
7. [Isi folder](#7-isi-folder)

## 1. Apa ini?

| Masalah | Solusi kit |
|---|---|
| Kuota Claude Pro cepat habis | Claude hanya membaca `CLAUDE.md` pendek. Kerja rutin dikerjakan skrip (tanpa kuota). |
| Sesi putus karena limit | Ketik `checkpoint` sebelum limit habis, `lanjut` di sesi baru. Pekerjaan juga disimpan otomatis tiap langkah. |
| Push ke `production` = rilis | Claude tidak bisa push, deploy, atau commit kode ke `main`/`production` (hanya `docs/KEPUTUSAN.md` lewat `save.sh`). Push hanya Anda. |
| Secret bocor | Setiap commit diperiksa otomatis. Claude tidak bisa membaca/menulis `.env` berisi secret; `.env.example` (tanpa secret) boleh. |
| Tampilan sering berubah, backend ikut dibongkar | **UI dulu** (v1.7.0): tampilan dibuat dengan data tiruan dan Anda `setuju` dulu, baru Kontrak API dan backend dibuat. |
| Hasil sesuai PRD, tapi tidak sesuai harapan | Keinginan terbaru Anda menang atas PRD. Claude meninjau PRD sebelum tiap fitur dan mencatat koreksi selera Anda. |
| Kualitas kode | Tiap fitur punya kriteria terima + test, test UI di browser (Playwright) untuk fitur bertampilan, review ringan (termasuk keamanan dan migrasi DB), lalu `scripts/check.sh` (test + typecheck + lint + build + test UI). |

**Istilah:**

| Istilah | Arti |
|---|---|
| Terminal | Tempat mengetik perintah. Ubuntu: *Terminal*/SSH. Windows: **Git Bash**. |
| Branch | Jalur kerja terpisah (lihat "Alur branch" di bawah). |
| Commit / Push / Merge | Simpan di Git / kirim ke GitHub / gabungkan branch. |
| Hook | Pemeriksaan otomatis Git saat commit. |
| UAT | Anda mencoba hasilnya sendiri. |

**Alur branch:**

| Tahap | Branch | Siapa yang menguji |
|---|---|---|
| Lokal | branch fitur, mis. `feat/F01-login` | Anda, di komputer sendiri (`scripts/dev.sh`) |
| Staging | branch staging (bawaan `main`) | Anda, di URL staging |
| Production | `production` | Pengguna aplikasi |

1. Uji lokal selalu di branch fitur. Claude menulis branch-nya di awal "Cara uji".
2. Push ke staging atau `production` = deploy otomatis.
3. Arahnya satu: fitur → `main` → `production`. Langkahnya: bagian 5 "Alur rilis".
4. Nama branch dibaca dari `PROJECT.yaml` (`staging_branch`, `default_branch`), jadi project lama dengan nama lain tetap jalan.

## 2. Persiapan komputer (sekali)

Pakai VPS dan laptop? Kerjakan 2A di VPS **dan** 2B di laptop.

### 2A. VPS / Linux Ubuntu

Buka terminal (atau SSH ke VPS), lalu jalankan perintah di bawah **satu blok per langkah**.

**Langkah 1 — pasang Git, curl, dan GitHub CLI**

```bash
sudo apt update
sudo apt install -y git curl gh
```

Hasil yang benar: perintah selesai tanpa tulisan `E:` (error).

**Langkah 2 — pasang `yq` versi 4**

> Penting: jangan memakai `sudo apt install yq`, karena paket itu versi lain yang **tidak cocok**.

```bash
sudo curl -sSfL -o /usr/local/bin/yq https://github.com/mikefarah/yq/releases/latest/download/yq_linux_amd64
sudo chmod +x /usr/local/bin/yq
yq --version
```

Hasil yang benar: `yq (https://github.com/mikefarah/yq/) version v4.…`

**Langkah 3 — pasang `gitleaks`**

```bash
GL=8.21.2
curl -sSfL https://github.com/gitleaks/gitleaks/releases/download/v$GL/gitleaks_${GL}_linux_x64.tar.gz | sudo tar xz -C /usr/local/bin gitleaks
gitleaks version
```

Hasil yang benar: `8.21.2` (atau versi lain yang Anda pasang). Versi terbaru ada di [halaman rilis gitleaks](https://github.com/gitleaks/gitleaks/releases).

**Langkah 4 — pasang Claude Code**

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

Tutup lalu buka lagi terminal, kemudian cek:

```bash
claude --version
```

Hasil yang benar: muncul nomor versi. Panduan resmi bila ada kendala: <https://code.claude.com/docs/en/setup>.

**Langkah 5 — login GitHub** (supaya bisa mengambil repo private)

```bash
gh auth login
```

Pilih: `GitHub.com` → `HTTPS` → `Yes` (authenticate Git) → `Login with a web browser`. Salin kode yang muncul, buka link yang diberikan, tempel kodenya.

Hasil yang benar: `✓ Logged in as aldhix`.

Lanjut ke [bagian 3](#3-project-baru) atau [bagian 4](#4-project-lama-adopsi).

### 2B. Laptop Windows (Git Bash)

**Langkah 1 — pasang Git for Windows**

Unduh dari <https://git-scm.com/download/win> dan pasang dengan pilihan bawaan (cukup klik *Next*). Ini juga memasang aplikasi **Git Bash**.

Mulai sekarang, **semua perintah dijalankan di Git Bash**, bukan di PowerShell atau Command Prompt. Buka dari menu Start → ketik *Git Bash*.

**Langkah 2 — siapkan folder alat `~/bin`**

`~` adalah folder pengguna Anda (`C:\Users\<nama-anda>`). Jalankan di Git Bash:

```bash
mkdir -p ~/bin
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

Hasil yang benar: tidak ada pesan apa pun.

**Langkah 3 — pasang `yq` versi 4**

```bash
curl -sSfL -o ~/bin/yq.exe https://github.com/mikefarah/yq/releases/latest/download/yq_windows_amd64.exe
yq --version
```

Hasil yang benar: `yq (https://github.com/mikefarah/yq/) version v4.…`

**Langkah 4 — pasang `gitleaks`**

```bash
GL=8.21.2
curl -sSfL -o ~/gitleaks.zip https://github.com/gitleaks/gitleaks/releases/download/v$GL/gitleaks_${GL}_windows_x64.zip
powershell -NoProfile -Command "Expand-Archive -Force \"$HOME\\gitleaks.zip\" \"$HOME\\bin\""
rm ~/gitleaks.zip
gitleaks version
```

Hasil yang benar: `8.21.2`.

**Langkah 5 — pasang Claude Code**

Buka **PowerShell** (hanya untuk langkah ini), lalu jalankan:

```powershell
irm https://claude.ai/install.ps1 | iex
```

Tutup PowerShell, kembali ke **Git Bash**, lalu cek:

```bash
claude --version
```

Hasil yang benar: muncul nomor versi. Panduan resmi: <https://code.claude.com/docs/en/setup>.

**Langkah 6 — login GitHub**

Git for Windows akan membuka jendela login GitHub otomatis saat pertama kali Anda mengambil repo private . Ikuti saja jendela tersebut.

### 2C. Pasang plugin Claude Code (VPS dan Windows sama)

1. Jalankan `claude`.
2. Ketik:
   ```text
   /plugin install superpowers@claude-plugins-official
   /plugin install frontend-design@claude-plugins-official
   ```
3. Keluar dengan `/exit`, lalu cek dari folder kit:
   ```bash
   scripts/check-plugins.sh
   ```
   Hasil yang benar: `✓ superpowers` dan `✓ frontend-design`.

## 3. Project baru

| # | Langkah | Hasil yang benar | Waktu |
|---|---|---|---|
| 1 | GitHub: buka repo kit → **Use this template** → **Create a new repository** → *Private*. | Repo baru muncul. | 2 menit |
| 2 | Clone (ganti `NAMA-REPO`): `git clone https://github.com/aldhix/NAMA-REPO.git` lalu `cd NAMA-REPO` | Tanpa tulisan `fatal:`. | 1 menit |
| 3 | `scripts/install-hooks.sh` | `✓ pre-commit` | 1 menit |
| 4 | `scripts/preflight.sh` | Baris terakhir `Hasil: SIAP (… WARN)`. WARN `project.id`/`project.name` masih placeholder dan `belum ada aplikasi` itu wajar: diisi Claude di F00. | 1 menit |
| 5 | `claude` → ceritakan aplikasi yang ingin dibuat. | Claude bertanya singkat, lalu menulis daftar fitur + estimasi sebagai kartu di papan fitur (siapkan dulu: bagian **Papan fitur** di bawah). | 10 menit |
| 6 | Ketik `fitur berikutnya`. | Claude memulai F00 (setup project), kartu teratas To Do. Aplikasi yang disebut di plan F00 didaftarkan di `PROJECT.yaml` setelah Anda `setuju`. Fitur aplikasi mulai F01. | — |
| 7 | Setup staging (sekali): ketik `bantu setup staging`. | Claude memandu sesuai [docs/kit/STAGING.md](STAGING.md). | 15–30 menit |

Setelah itu, lanjut ke [bagian 5](#5-kerja-sehari-hari).

## 4. Project lama (adopsi)

1. Ambil kit ke folder sementara:
   ```bash
   git clone https://github.com/aldhix/lean-vibe-kit.git ~/lean-kit-tmp
   ```
2. Masuk ke project lama (ganti dengan lokasi folder Anda; Windows Git Bash mis. `/c/Users/NAMA/projects/NAMA-PROJECT`), buat branch:
   ```bash
   cd ~/projects/NAMA-PROJECT
   git checkout -b chore/pasang-lean-kit
   ```
3. Salin file kit. File milik project (mis. `docs/DEPLOYMENT.md`, `.claude/settings.json`) **tidak ditimpa**:
   ```bash
   mkdir -p scripts .githooks .claude/hooks .claude/agents docs/kit docs/plans .kit/templates
   cp -R ~/lean-kit-tmp/scripts/. scripts/ && cp -R ~/lean-kit-tmp/.githooks/. .githooks/
   cp -R ~/lean-kit-tmp/.claude/hooks/. .claude/hooks/ && cp -R ~/lean-kit-tmp/.claude/agents/. .claude/agents/ && cp -R ~/lean-kit-tmp/docs/kit/. docs/kit/ && cp -R ~/lean-kit-tmp/.kit/templates/. .kit/templates/
   mkdir -p .github/workflows; for f in PROJECT.yaml .claude/settings.json .github/workflows/papan.yml docs/KEPUTUSAN.md docs/DEPLOYMENT.md; do if [ -e "$f" ]; then echo "lewati $f (sudah ada)"; else cp ~/lean-kit-tmp/"$f" "$f" && echo "+ $f"; fi; done
   ```
   Hasil yang benar: tanpa tulisan `No such file`. Ada `lewati .claude/settings.json`? Minta Claude: `gabungkan .claude/settings.json dengan ~/lean-kit-tmp/.claude/settings.json` (aturan pelindung `.env`).
4. `CLAUDE.md`:
   - Project belum punya → `cp ~/lean-kit-tmp/CLAUDE.md .`
   - Sudah punya → minta Claude: `gabungkan CLAUDE.md lama dengan ~/lean-kit-tmp/CLAUDE.md`.
5. Pasang hook dan cek:
   ```bash
   scripts/install-hooks.sh
   scripts/preflight.sh
   ```
   Hasil yang benar: `✓ pre-commit`. `WARN` placeholder di `PROJECT.yaml` wajar sampai langkah 6.
6. Jalankan `claude`, ketik: `isi PROJECT.yaml dari project ini` (termasuk perintah `test`, `dev`, `lint`, `build` tiap app). Pastikan `staging_branch` dan `default_branch` sesuai project (lihat "Alur branch" di bagian 1).
7. Ulangi `scripts/preflight.sh`. Hasil yang benar: `Hasil: SIAP`. Ada `WARN`? Ikuti petunjuk di barisnya (mis. isi email Git).
8. Simpan dan push branch:
   ```bash
   git add -A
   git commit -m "chore: pasang lean vibe kit"
   git push -u origin chore/pasang-lean-kit
   ```
9. Merge lewat Pull Request di GitHub. Hapus folder sementara: `rm -rf ~/lean-kit-tmp`.

### Upgrade kit (project yang sudah memakai kit)

Satu perintah, ±3 menit. VPS dan Git Bash sama. Folder kit dan project boleh di mana saja.

> **Contoh path:** `~/lean-vibe-kit` dan `~/projects/NAMA-PROJECT` hanya contoh. Ganti dengan lokasi folder Anda. Windows (Git Bash): mis. `/c/Users/NAMA/projects/NAMA-PROJECT`. Cek lokasi folder saat ini: `pwd`.

1. Pertama kali saja, ambil kit (lewati bila sudah punya folder kit):
   ```bash
   git clone https://github.com/aldhix/lean-vibe-kit.git ~/lean-vibe-kit
   ```
2. Masuk ke folder project, lalu jalankan skrip dari folder kit:
   ```bash
   cd ~/projects/NAMA-PROJECT
   ~/lean-vibe-kit/scripts/upgrade-kit.sh
   ```
   Hasil yang benar: ada baris `✓ Kit v<versi> ter-commit di branch chore/upgrade-kit-<versi> (lokal, belum di-push).` (`<versi>` = versi kit terbaru, mis. `1.1.5`).

   Upgrade berikutnya cukup `scripts/upgrade-kit.sh` dari folder project (lokasi kit diingat).
3. Jalankan `claude`, ketik `ke staging`, lalu push sesuai perintah dari Claude.

Yang dilakukan skrip: ambil kit terbaru (`git pull`), buat branch dari branch staging, salin `scripts/`, `.githooks/`, `.claude/hooks/`, `.kit/templates/`, `docs/kit/` (panduan kit; salinan lama `docs/STAGING.md`, `docs/KIT-GUIDE.md`, dan `templates/PROJECT.example.yaml` dihapus), dan `CLAUDE.md`. Di `.claude/settings.json` hanya aturan `.env` yang diganti; aturan Anda yang lain tetap. `.github/workflows/papan.yml` (papan fitur) selalu disalin. `docs/KEPUTUSAN.md` hanya dibuat bila belum ada. `docs/ROADMAP.md` lama tidak disentuh; isinya dipindah ke papan saat Claude menjalankan `buat papan` (lihat **Papan fitur**), lalu file itu dihapus. `PROJECT.yaml` tidak ditimpa (hanya `kit_version` dan komentar path contoh). Lalu `preflight.sh` dan commit. Tidak push.

| Pesan | Artinya |
|---|---|
| `ada perubahan belum di-commit` | Simpan pekerjaan dulu (ketik `checkpoint` ke Claude), ulangi. |
| `CLAUDE.md project bukan versi kit` | `CLAUDE.md` Anda punya aturan sendiri. Ketik ke Claude: `gabungkan CLAUDE.md dengan <folder-kit>/CLAUDE.md` (mis. `~/lean-vibe-kit/CLAUDE.md`). |
| `lokasi kit belum diketahui` | Jalankan dari folder kit seperti langkah 2: `<folder-kit>/scripts/upgrade-kit.sh`. |
| `app '…' belum punya: commands.dev …` | Ketik ke Claude: `lengkapi commands di PROJECT.yaml`. |
| Project punya app web, belum ada test UI (sebelum v1.4.11) | Ketik ke Claude: `pasang test UI Playwright`, lalu pasang browser (lihat "Test UI otomatis" di bagian 5). Fitur lama tidak diberi test mundur; test UI berlaku untuk fitur baru. |
| Project dibuat dari template sebelum v1.1.1 punya `tests/`, `CHANGELOG.md`, dan `README.md` milik kit | Boleh dihapus (bukan milik aplikasi Anda; panduan kini di `docs/kit/KIT-GUIDE.md`). Perintah ini hanya menghapus file kit, test aplikasi tetap: `git rm -r -q tests/run-all.sh tests/lib tests/sim tests/test_*.sh CHANGELOG.md`. Lalu ketik ke Claude: `tulis README.md untuk aplikasi ini`. |

## 5. Kerja sehari-hari

### Yang Anda ketik ke Claude

| Ketik | Claude melakukan |
|---|---|
| Kebutuhan bebas, mis. `tambah tombol logout` | Baris `Estimasi: Claude ±X menit · Anda ±Y menit · kuota ... · jalur ...` (jalur = fitur/subfitur/fix kecil/UI kecil) → alur per fitur di branch → laporan **Hasil · Cara uji · Langkah berikutnya**. |
| `MVP oke` | Semua fitur `MVP:` sudah Anda uji dan pas. Claude mencatatnya di `docs/KEPUTUSAN.md`; sejak itu fitur `Kelola:` boleh dikerjakan (sebelumnya `lanjut`/`fitur berikutnya` menulis `tunggu owner ketik MVP oke`). |
| `checkpoint` | Simpan pekerjaan + langkah berikutnya, kartu fitur aktif dipindah ke Progress/Review, balas 1 baris. Pakai saat limit hampir habis. |
| `tambah fitur <nama>` | Ide fitur mendadak dicatat sebagai kartu baru di kolom **Backlog** papan (belum dikerjakan). Mau dikerjakan → geser kartunya ke **To Do** di papan. |
| `lanjut` | Baca posisi kerja dari Git + fitur aktif/berikutnya, lanjutkan. Pakai di sesi atau akun baru. |
| `fitur berikutnya` | Ambil kartu teratas di kolom **To Do** papan fitur, pindahkan ke Progress, lalu mulai alur fitur. Bila Anda masih di branch fitur yang sudah di staging, Claude bilang: mulai dari `main`. |
| `fitur berkelompok` | Opsional. Claude mengusulkan 2–3 kartu To Do teratas yang kecil dan tidak saling bergantung, untuk dikerjakan sekaligus: satu kali tanya jawab, satu `setuju`, satu kali uji. Tidak ada yang cocok → Claude bilang, lalu lanjut satu fitur. Detail: **Fitur berkelompok** di bawah. Anda juga bisa menyebut sendiri, mis. `kerjakan F05 F06 sekaligus`. |
| Perubahan UI kecil + nama file/halaman, mis. `rapikan tombol Simpan di halaman Shinobi (frontend/src/pages/Shinobi.jsx)` | Jalur ringan: langsung edit maks. 2 file, tanpa brainstorming/plan. Sebut file atau URL halaman agar cepat dan hemat kuota. Screenshot? Crop ke bagian yang diubah. |

**Yang Anda alami per fitur** (aturannya untuk Claude ada di `CLAUDE.md`):

| Saat | Yang Anda lakukan |
|---|---|
| Fitur baru (F00 setup, lalu F01, F02, …) | Baca saran Claude: bagian PRD yang berisiko meleset + rekomendasinya, maks. 1 pertanyaan. Cocok semua → balas `ok`. Setelah itu ikuti **label giliran** di bawah: ⏳ = tunggu saja, ✅ = giliran Anda. Subfitur (tambahan kecil ≤ ±45 menit atas fitur yang sudah di staging/rilis) / fix kecil / UI kecil: langsung dikerjakan di chat, tanpa rencana dan tanpa `setuju`; lebih besar atau mengubah alur = fitur baru. Jalur yang dipilih Claude terlihat di baris Estimasi. |
| F00 project web + API | Pilih A (satu domain) atau B (dua layanan). Detail: `docs/kit/STAGING.md` Langkah 0. |
| Fitur butuh fitur lain yang belum di staging | Biasanya diminta UAT + `ke staging` fitur itu dulu. |
| Fitur bertampilan: **UI dulu** (v1.7.0) | 1) Claude membuat tampilan dulu dengan **data tiruan** (data pura-pura, belum ada backend). Selama itu pesannya berlabel ⏳, tidak perlu dijawab. Selesai → pesan `✅ UI SIAP DICOBA: giliran Anda` berisi daftar layar dan cara mencoba. 2) Anda coba, minta ubah sampai pas (yang diubah hanya tampilan, langsung di chat, jadi hemat kuota). 3) Ketik `setuju` (Claude mencatat versi tampilan ini di plan). 4) Baru setelah itu Claude menulis **Kontrak API** (diturunkan dari tampilan yang Anda setujui), backend, menyambungkan tampilan ke backend, lalu test (sekali tulis). 5) Anda uji lokal seperti biasa. Tampilan berupa alur (wizard, form bertahap): Claude juga menanyakan contoh aplikasi atau screenshot acuan. Ubah tampilan setelah `setuju`: kontrak dan test ikut diperbarui. |
| Mau mengubah fitur yang belum `ke staging` | Bilang saja perubahannya. Claude memperbaiki di branch yang sama (bukan subfitur baru), lalu Anda uji ulang. Bila alur, data, atau tampilan yang sudah disetujui berubah, Claude memperbarui rencana dan meminta `setuju` lagi. |
| Fitur dibatalkan / perubahan mengenai 2 fitur atau lebih | Claude membuat analisis dampak dulu (`docs/AUDIT-<tanggal>.md`): apa saja yang terkena + usulan perubahan kartu. Ketik `setuju`, baru lanjut. Perubahan satu fitur saja: cukup revisi (baris di atas) atau subfitur. |
| Setelah PRD dianalisis | Buka **chat baru** untuk F00 (ketik `lanjut`), agar PRD yang sudah dibaca tidak ikut terkirim terus. Tiap kartu menyebut bagian PRD-nya (mis. `PRD §3.2`); Claude hanya membaca bagian itu. Kartu dibagi: fitur `MVP:` (alur utama dengan data contoh dari seeder, termasuk akun login contoh; tanpa layar kelola) dikerjakan dulu, fitur `Kelola:` (master data, CRUD admin, pengaturan) belakangan. Uji MVP di staging; konsep berubah → cukup ubah fitur MVP. Sudah pas → ketik `MVP oke`, baru fitur Kelola dikerjakan. |
| Fitur bertampilan | Claude menyarankan tugas utama layar itu dan apa yang bisa dibuang; pengguna diambil dari `docs/KEPUTUSAN.md`. Aturan bisnis ditulis sebagai contoh kasus ("Bila …, maka …"), ditambah **kasus uji** (mis. siswa membuka halaman guru → ditolak); cek dan koreksi sebelum `setuju`. Tampilan mengikuti **Prinsip desain tetap** di bawah. |
| Fitur siap UAT | Pekerjaan sudah tersimpan otomatis. Buka chat baru, ketik `lanjut` (tidak perlu `checkpoint`). Satu chat per fitur membuat Claude tetap paham konteks dan tetap berbahasa Indonesia. |
| Ada variabel env baru | Buat `.env` sekali dengan perintah dari Claude (`cp .env.example .env`), isi nilainya, ketik `sudah`. Daftar variabel: tabel `docs/DEPLOYMENT.md`. |
| Laporan selesai | UAT lokal: lihat Alur rilis di bawah. |

**Subagen (asisten AI terpisah):** untuk **fitur besar** (estimasi Claude > ±60 menit yang mengubah aplikasi web + API), Claude di chat (sesi utama) membagi kerja ke subagen yang modelnya sudah ditetapkan di `.claude/agents/`. Fitur lain dikerjakan Claude sendiri di chat (lebih hemat: tidak membaca ulang aturan dan kode di asisten lain); `reviewer` tetap memeriksa setiap fitur. Anda tidak perlu mengganti `/model`.

| Subagen | Model | Tugas | Kapan |
|---|---|---|---|
| `backend` | Sonnet | Kode aplikasi `api` (Laravel = PHP; Node, mis. Hono = TypeScript; Axum = Rust) + test | Fitur besar; fitur bertampilan baru setelah Anda `setuju` UI; jalan di latar belakang |
| `frontend` | Sonnet | Kode aplikasi `web` (React + TypeScript) + test | Fitur besar: membangun UI data tiruan (revisi Anda dikerjakan chat utama), lalu menyambung API bersamaan dengan `backend` (paralel) |
| `reviewer` | Opus | Review ringan (logika, struktur, UI, keamanan); hanya membaca | Setelah `backend` dan `frontend` selesai dan test lulus |

1. Agar `backend` dan `frontend` tidak saling menebak, plan memuat **Kontrak API** lengkap: alamat endpoint, data yang dikirim, **parameter query** (filter, cari, urutan/sort, halaman/paginasi beserta nilai bawaannya), bentuk jawaban (termasuk info halaman), dan pesan error (tiap error berupa contoh JSON lengkap; data tiruan di test `frontend` menyalinnya). Daftar pilihan/warna/status hanya dikirim API, tidak disalin ke web. Yang tidak tertulis di kontrak tidak boleh dipakai; `reviewer` mengeceknya butir demi butir. Contoh format: `.kit/templates/PLAN.example.md`.
2. Subagen yang sedang jalan tampil di panel di bawah kotak ketik Claude Code (berwarna: biru `backend`, hijau `frontend`, ungu `reviewer`). Daftar lengkap: ketik `/tasks`.
3. Subagen minta izin (mis. menjalankan perintah) → pertanyaannya muncul di chat utama dengan nama subagennya. Jawab seperti biasa.
4. Subfitur, fix kecil, perubahan UI kecil, dan fitur yang tidak besar dikerjakan langsung di chat, tanpa `backend`/`frontend` (lebih hemat).
5. Temuan `reviewer` berlabel: `WAJIB` (langsung diperbaiki), `SARAN` (diperbaiki bila kecil, selebihnya dicatat), `ATURAN BARU` (mengubah perilaku pengguna, mis. batas percobaan per WiFi). Untuk `ATURAN BARU`, Claude bertanya dulu kepada Anda beserta angka usulan dan dampaknya; tanpa `setuju` tidak dipakai.
6. Kuota: UI dulu menghemat kuota bila tampilan sering diubah (backend tidak dibongkar ulang); bila tampilan langsung pas, ±5–10% lebih boros karena frontend disentuh dua kali. Dua subagen paralel memakai kuota lebih cepat per menit, dan `reviewer` memakai Opus. Kuota hampir habis? Ketik `checkpoint`.
7. Hemat token: subagen tidak memuat `CLAUDE.md` (cukup aturan di file subagennya + `docs/KEPUTUSAN.md`).

Sumber: [dokumentasi subagen Claude Code](https://code.claude.com/docs/en/sub-agents).

**Fitur berkelompok (opsional):** 2–3 fitur kecil dikerjakan sebagai satu paket, agar Anda cukup menyetujui dan menguji sekali.

| Hal | Aturannya |
|---|---|
| Syarat | Tiap fitur kecil (±30 menit Claude), tidak saling membutuhkan, bukan login/pembayaran. File yang sama hanya boleh ditambah baris kecil (mis. 1 baris route atau menu). Claude ragu → dikerjakan satu per satu. |
| Branch | **Satu** branch untuk paket, mis. `feat/F05-F07-siswa-jurusan`. Di papan, field Branch ketiga kartunya sama. Pola tetap: branch paket → `main` (staging) → `production`. |
| Persetujuan | Satu kali tanya jawab (maks. 1 pertanyaan untuk semua fitur), satu plan berisi bagian per fitur + daftar file yang disentuh, satu `setuju`. |
| Pengerjaan | Fitur dikerjakan berurutan di branch yang sama (tiap fitur disimpan sendiri), lalu satu review dan satu `scripts/check.sh`. |
| Uji | Satu kali: `git checkout <branch paket>` → `scripts/dev.sh` → centang checklist yang dikelompokkan per fitur. |
| Ada yang gagal | Claude memperbaiki di branch yang sama, Anda uji lagi. Mau menunda satu fitur saja? Bilang ke Claude; Claude menjelaskan pilihannya dulu (fitur itu dibatalkan dari paket). |
| `ke staging` / `rilis` | Sekali untuk semua fitur paket; ketiga kartunya ikut pindah ke Staging/Done. |

Kenapa satu branch, bukan satu branch per fitur? Bila tiap fitur punya branch sendiri, file bersama (route, menu) bentrok saat digabung ke `main`, dan Anda harus pindah branch untuk menguji tiap fitur. Satu branch menghindari keduanya. Gantinya: fitur dalam satu paket naik ke staging dan rilis bersama-sama.

**Prinsip desain tetap:** berlaku untuk semua tampilan, tanpa perlu Anda minta (form pendek maks. 5 isian, daftar pilih bisa dicari, maks. 2 tombol aksi lalu menu titik tiga ⋮, form rapi, navbar + menu akun, sidebar yang bisa diciutkan). Daftar lengkapnya: [docs/kit/DESAIN.md](DESAIN.md).

**Tampilan modern (v1.4.14):** semua aplikasi bergaya dashboard masa kini: minimalis dan padat (banyak ikon, tombol dan isian kecil), tema **terang + gelap** (ikut perangkat, bisa diganti di menu akun), gerak halus, nyaman di HP, tablet, dan laptop. Alatnya Tailwind CSS + ikon lucide-react. Di F00 Claude memasang tema dari `.kit/templates/tema.example.css` dan menanyakan **satu warna aksen** (bawaan indigo), lalu mencatatnya di `docs/KEPUTUSAN.md`. Di HP/tablet tombol tetap terlihat kecil, tapi area sentuhnya 44px agar tidak salah pencet. Project lama: setelah `upgrade-kit.sh`, ketik `pasang tema modern` sekali (Claude menyalin template dan menanyakan warna aksen); aturan berlaku untuk layar baru, layar lama dirapikan saat fiturnya disentuh.

**Aplikasi 3D (v1.4.13):** hanya bila project Anda menampilkan model 3D di browser (three.js + file `.glb` dari Blender). Claude lalu mengikuti [docs/kit/3D.md](3D.md): app `anim` (Python + Blender) dan `web`, F00 3D (lembar kontak karakter untuk Anda pilih), F01 gerbang (satu karakter + satu gerakan harus Anda setujui dulu), dan ekspor yang otomatis gagal bila tangan/badan menembus benda. Blender dipasang sekali di VPS (perintah di 3D.md bagian 2); `preflight.sh` memberi WARN bila belum ada. Project non-3D tidak terpengaruh.

**Pilihan API (v1.8.0):** dipilih sekali saat F00. Boleh lebih dari satu dalam satu project. Project yang sudah jalan tidak berubah.

| Pilihan | Bahasa | Database dan deploy bawaan | Cocok untuk |
|---|---|---|---|
| Laravel | PHP | MySQL, Laravel Cloud | Aplikasi umum: login, admin, laporan, antrean. Paling cepat dikerjakan Claude. |
| Hono | TypeScript | Firestore, Google Cloud Run | API ringan, mis. layanan kecil atau webhook. |
| Axum | Rust | PostgreSQL, Laravel Cloud | API yang harus sangat cepat dan hemat memori. Menulis kode dan build lebih lama daripada Laravel/Hono. |

**Memakai Axum (Rust):** Claude memasang kerangka dari `.kit/templates/axum` dan mengikuti [docs/kit/AXUM.md](AXUM.md). Yang Anda siapkan sekali per komputer:

1. Pasang Rust.
   - VPS Ubuntu:
     ```bash
     sudo apt install -y build-essential
     curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
     ```
   - Windows: unduh dan jalankan `rustup-init.exe` dari <https://rustup.rs>, ikuti pilihan bawaan (termasuk pemasangan *Visual Studio C++ Build Tools* bila diminta).
2. Tutup lalu buka lagi terminal, cek: `cargo --version`. Hasil yang benar: `cargo 1.94` atau lebih baru. Lebih lama → `rustup update`.
3. Nyalakan PostgreSQL (butuh Docker): jalankan perintah baris **PostgreSQL** di tabel "Database untuk test bersamaan" di bawah. Untuk Axum ini **wajib**, karena semua test memakai PostgreSQL sungguhan.
4. Buat database untuk uji lokal (ganti `nama_database`, sama dengan yang di `.env`):
   ```bash
   docker exec test-postgres createdb -U postgres nama_database
   ```
   Hasil yang benar: tidak ada tulisan apa pun.

Folder `target/` (hasil build) bisa beberapa GB. Disk penuh → jalankan `cargo clean` di folder API. Deploy: [STAGING.md](STAGING.md) bagian "Laravel Cloud (Axum API)".

**Bahasa pemrograman (v1.4.9):** project baru memakai **TypeScript** untuk frontend React dan backend Node (mis. Hono); Laravel tetap PHP dan Axum memakai Rust. TypeScript menangkap salah ketik nama field atau tipe data sebelum aplikasi dijalankan. Project lama berbahasa JavaScript tetap jalan; pindah ke TypeScript dikerjakan sebagai fitur terpisah.

**Database untuk test bersamaan:** bila dua orang/tab menyimpan data yang sama di detik yang sama, test-nya harus jalan di **jenis database yang sama dengan production**. SQLite (database test bawaan Laravel) memproses permintaan satu per satu, jadi masalah yang muncul di MySQL production tidak pernah tertangkap. Jenis database dibaca Claude dari `depends_on` app di `PROJECT.yaml` (mis. `depends_on: [mysql]`). Bila database itu belum ada di komputer Anda, test dilewati dan laporan Claude memuat label `belum teruji bersamaan`: artinya `reviewer` sudah memeriksa kodenya secara manual, tapi belum diuji sungguhan.

Agar diuji sungguhan, jalankan database test sekali (butuh Docker; di Windows pakai Docker Desktop, perintahnya sama di Git Bash). Database ini kosong, hanya untuk test, dan hanya bisa diakses dari komputer itu sendiri (`127.0.0.1`):

| Production | Perintah (sekali saja) | Alamat yang dipakai test |
|---|---|---|
| MySQL | `docker run -d --name test-mysql --restart unless-stopped -p 127.0.0.1:3307:3306 -e MYSQL_ALLOW_EMPTY_PASSWORD=yes -e MYSQL_DATABASE=test_bersamaan mysql:8.4` | `127.0.0.1:3307`, user `root` tanpa password, database `test_bersamaan` |
| PostgreSQL | `docker run -d --name test-postgres --restart unless-stopped -p 127.0.0.1:5433:5432 -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=test_bersamaan postgres:17` | `127.0.0.1:5433`, user `postgres` tanpa password, database `test_bersamaan` |
| Firestore | emulator Firestore (Claude menuliskan perintahnya saat F00/fitur pertama yang butuh) | `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` |

Cek: `docker ps`. Hasil yang benar: ada baris `test-mysql` (atau `test-postgres`) dengan status `Up`. `--restart unless-stopped` = database ikut menyala lagi setelah komputer/VPS restart. Belum punya Docker? Tidak apa-apa; test tetap jalan, hanya ditandai `belum teruji bersamaan`.

**Test UI otomatis (Playwright, v1.4.11):** Playwright = alat yang membuka aplikasi web di browser sungguhan (tanpa jendela) lalu mengklik dan mengetik seperti pengguna. Untuk fitur bertampilan, rencana memuat bagian **Test UI** (maks. ±5 butir: alur utama + hal yang terlihat di layar, mis. skeleton saat memuat, klik ganda hanya mengirim sekali, pesan error hilang saat isian diubah, tombol per status, dua tab). Subagen `frontend` menulis dan menjalankan test itu sendiri di ukuran HP (390 px) dan desktop sampai lulus, sebelum `reviewer`. Data API diambil dari contoh JSON di Kontrak API (mock), jadi backend dan database tidak perlu menyala. `scripts/check.sh` ikut menjalankannya.

Pasang browser-nya sekali per project (±300 MB). Claude menyiapkan paketnya di F00 (project lama: ketik `pasang test UI Playwright`); Anda cukup menjalankan:

| Komputer | Perintah (sekali, dari folder project) |
|---|---|
| VPS Ubuntu | `cd apps/web && npx playwright install --with-deps chromium` (diminta password `sudo` untuk paket sistem) |
| Windows (Git Bash) | `cd apps/web && npx playwright install chromium` |

`apps/web` = contoh; pakai `path` app web di `PROJECT.yaml`. Cek: `scripts/preflight.sh`. Hasil yang benar: baris `OK ... browser Playwright siap (test UI)`. Belum dipasang? Tidak apa-apa; test UI dilewati, laporan Claude memuat label `belum teruji browser`, dan `reviewer` memeriksa tampilan dari kode secara manual. Sumber perintah: https://playwright.dev/docs/browsers

**Fitur yang punya status** (mis. draf, terjadwal, terbit): rencana memuat tabel **status × tombol/label** (tombol dan label apa yang muncul di tiap status). Cek tabel ini sebelum `setuju`; tiap barisnya diuji.

**Label giliran (v1.9.0):** baris pertama pesan Claude memberi tahu apakah Anda perlu menjawab. Cukup baca baris itu.

| Baris pertama | Artinya | Yang Anda lakukan |
|---|---|---|
| `⏳ SEDANG DIKERJAKAN: belum perlu dijawab` | Rencana, tampilan, atau revisi masih dikerjakan. | Tunggu. Mau mengubah sesuatu? Boleh langsung bilang. |
| `✅ UI SIAP DICOBA: giliran Anda` | Semua layar selesai dan tersimpan. | Coba dulu, lalu ketik `setuju` atau sebut yang diubah. |
| `✅ RENCANA SIAP: giliran Anda` | Fitur tanpa tampilan: rencana siap dibaca. | Baca, lalu ketik `setuju` atau sebut yang diubah. |

Terlanjur mengetik `setuju` saat masih ⏳? Aman: belum berlaku, backend tidak dimulai. Setelah revisi, Claude mengirim label ✅ baru.

**Keinginan Anda menang (v1.9.0):**

| Hal | Aturannya |
|---|---|
| Anda minta hal yang berbeda dari PRD | Claude mengikuti Anda dan memperbarui PRD. Dampak besar (mis. data hilang) → Claude memperingatkan 1 baris dulu. |
| Koreksi selera, mis. "tombol terlalu besar" | Dicatat di `docs/KEPUTUSAN.md` bagian **Selera owner** (maks. 10 baris), dipakai di fitur berikutnya. Claude menulis `Dicatat: …`. Salah catat? Ketik mis. `hapus dari selera: tombol kecil`. |
| Pertanyaan | Claude memberi saran dulu, maks. 1 pertanyaan per balasan. `ok` = pakai saran. |

Agar Claude paham sejak awal, tulis pengguna aplikasi Anda di `docs/KEPUTUSAN.md`, mis. `Pengguna utama: guru dan siswa, sebagian besar lewat HP.`

**Cek skill benar-benar dipakai:** di layar Claude Code muncul baris seperti `Skill(brainstorming-ringkas)` atau `Skill(plan-fitur)` (dan `frontend-design` di subagen `frontend` untuk halaman baru), dan laporan Claude diawali `Skill dipakai: ...`. Bila tidak muncul, ketik: `ikuti alur per fitur di CLAUDE.md`.

### Hemat token (limit tidak cepat habis)

Setiap langkah Claude mengirim ulang **seluruh isi chat**. Makin panjang chat, makin cepat limit habis, walau pertanyaannya pendek. Kebiasaan yang paling berpengaruh:

1. **Satu chat = satu tugas**: analisis PRD, F00, dan tiap fitur di chat sendiri. Selesai → buka chat baru, ketik `lanjut`. Claude mengingatkan sekali.
2. **PRD dibaca per bagian**: sebut bagiannya, mis. `baca PRD §3.5 saja`, bukan `baca PRD`.
3. **Fitur besar dibagi tahap** (> ±2 jam): tiap tahap selesai tersimpan otomatis; buka chat baru + `lanjut`.
4. Cek isi konteks: ketik `/context`. Saran otomatis: `/usage` (Claude Code terminal/VS Code).

Yang sudah diatur kit: keluaran test/build ringkas (log utuh di `tmp/run/`), plan maks. ±4 KB, subagen hanya untuk fitur besar dan tanpa `CLAUDE.md`, aturan yang jarang dipakai ada di skill `.claude/skills/` (dibaca saat dipakai saja). Sumber: [Manage costs](https://code.claude.com/docs/en/costs), [Prompt caching](https://code.claude.com/docs/en/prompt-caching).

### Papan fitur (GitHub Projects)

Daftar fitur ada di papan GitHub Projects, satu papan per project. Kolom: **Backlog** (ide) → **To Do** (antrian, urutan = prioritas) → **Progress** (dikerjakan) → **Review** (siap UAT lokal) → **Staging** → **Done**. Claude memindah kartu sampai Review. Staging dan Done dipindah otomatis oleh GitHub Actions saat Anda push `main`/`production` (tidak memakai kuota Claude). Anda boleh menggeser kartu Backlog ↔ To Do dan mengubah urutan To Do kapan saja.

Persiapan (sekali per project, ±10 menit):

1. VPS dan Windows (Git Bash), sekali per komputer: beri izin papan ke `gh`.
   ```bash
   gh auth refresh -s project,read:org
   ```
   Buka link yang tampil, masukkan kodenya. Hasil yang benar: `✓ Authentication complete`.
2. Buat token untuk GitHub Actions: buka https://github.com/settings/tokens → **Generate new token (classic)** → Note: `papan-fitur` → centang **tiga** izin: `repo`, `project`, dan `read:org` (ada di dalam grup `admin:org`; centang `read:org` saja) → **Generate token** → salin (diawali `ghp_`). Token bawaan Actions tidak bisa membuka papan milik akun pribadi; token fine-grained juga belum mendukungnya. `read:org` tetap wajib walau papan milik akun pribadi: `gh` memeriksa jenis pemilik (akun pribadi atau organisasi) dan tanpa izin ini gagal dengan pesan `unknown owner type`.
   Sumber: https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions
3. Simpan token sebagai secret repo (ganti `<nama-repo>`), tempel token saat diminta:
   ```bash
   gh secret set PROJECT_TOKEN -R <akun>/<nama-repo>
   ```
   Hasil yang benar: `✓ Set Actions secret PROJECT_TOKEN`.
4. Ketik ke Claude: `buat papan`. Claude menjalankan `scripts/board.sh buat` dan memberi link papan.
5. Buka link papan → tab **View 1** → **Layout: Board**. Kartu tampil sebagai kolom.

Project lama (dari kit ≤ 1.5.0 dengan `docs/ROADMAP.md`): jalankan `upgrade-kit.sh` seperti biasa, lakukan langkah 1–3 di atas, lalu di branch upgrade ketik ke Claude `buat papan`. Semua baris ROADMAP jadi kartu sesuai statusnya (`belum` → To Do, `sedang` → Progress, `UAT lokal` → Review, `staging` → Staging, `rilis`/`batal` → Done), lalu `docs/ROADMAP.md` dihapus. Lanjutkan langkah 5, lalu `ke staging`.

Papan gagal dibaca (internet putus, izin belum diberi) → Claude tetap bekerja dan menyebutnya di laporan. Kartu tidak pindah ke Staging/Done → buka tab **Actions** di repo → run **papan-fitur** terakhir. Arti pesannya:

| Pesan | Artinya | Perbaikan |
|---|---|---|
| `Secret PROJECT_TOKEN belum diisi` (kuning) | Secret belum dibuat | Langkah 2–3 |
| `PROJECT_TOKEN tidak valid` | Token salah tempel, kedaluwarsa, atau dicabut | Langkah 2–3 (token baru) |
| `PROJECT_TOKEN tidak valid atau kurang izin read:org` (atau `project`) | Izin token kurang | Langkah 2–3, centang ketiga izin |
| `PROJECT_TOKEN bukan token classic` | Token fine-grained | Langkah 2–3, pilih **classic** |

Setelah secret diganti: run yang gagal → **Re-run jobs**. Hasil yang benar: run hijau, kartu pindah. Token kedaluwarsa → GitHub juga mengirim email "workflow failed".

### Alur rilis (Claude menyiapkan, Anda push)

| # | Anda ketik ke Claude | Claude melakukan | Anda menjalankan |
|---|---|---|---|
| 1 | — | Laporan + "Cara uji" (diawali `Branch: feat/...`). | Pastikan di branch itu (`git branch --show-current`; bila beda, `git checkout <branch>`), lalu `scripts/dev.sh` (semua app menyala; Ctrl+C untuk berhenti) dan centang checklist kriteria terima. |
| 2 | `ke staging` | `scripts/promote.sh staging`: merge branch fitur ke `main` (lokal). | Perintah push dari Claude, mis. `git push origin main`. Kartu pindah ke Staging otomatis. Tunggu deploy, uji di URL staging. |
| 3 | `rilis` | `scripts/promote.sh production`: `main` di-merge ke `production` (lokal). Rilis pertama: branch `production` dibuat otomatis. | 1 perintah push dari Claude: `git push origin production`. Kartu pindah ke Done otomatis. Cek production. |

Hasil yang benar setelah push: tidak ada tulisan `rejected`.

Skrip berhenti aman bila ada perubahan belum disimpan atau konflik; tidak ada yang berubah. `rilis` juga berhenti bila `main` di komputer punya kode yang belum di-push (belum diuji di staging): jalankan `git push origin main`, uji staging, lalu ketik `rilis` lagi. Bila branch kerja lain yang belum di staging mengubah file yang sama, `promote.sh` (dan `preflight.sh`) menampilkan `WARN <file> juga diubah di <branch>`.

## 6. Kalau ada masalah

| Pesan / gejala | Solusi |
|---|---|
| `✗ superpowers` / `✗ frontend-design` | Pasang plugin: bagian 2C. |
| `yq tidak ditemukan` / `bukan yq v4` | Ulangi pemasangan `yq` (2A langkah 2 / 2B langkah 3). Ubuntu: `sudo apt remove yq` dulu. |
| `Git hooks belum terpasang` | `scripts/install-hooks.sh` |
| `gitleaks tidak ditemukan` (WARN) | Boleh diabaikan sementara. Sebaiknya pasang (2A langkah 3 / 2B langkah 4). |
| `Permission denied` saat `scripts/...` | `chmod +x scripts/*.sh .githooks/* .claude/hooks/*` |
| `file berakhiran baris Windows (CRLF)` | `git checkout -- .githooks scripts .claude/hooks` |
| `Commit ditolak: terdeteksi kemungkinan secret` | Hapus secret dari file. Simpan di `.env` (tidak ikut commit). |
| `⚠ Ada perubahan migrasi database` (dari `promote.sh`) | Struktur database berubah saat deploy. Saat `rilis`: backup database production dulu, lalu push. |
| `composer.lock butuh PHP ≥ …` (WARN preflight) | Ketik ke Claude: `samakan versi PHP di composer.json`. |
| `cargo tidak ditemukan` / `Cargo.lock belum di-commit` (WARN preflight) | Pasang Rust: bagian 5 "Memakai Axum (Rust)". `Cargo.lock`: ketik ke Claude `commit Cargo.lock`. |
| `Connection refused` saat test API Axum | Database test belum menyala: `docker start test-postgres`. Belum pernah dibuat → bagian 5 "Database untuk test bersamaan". |
| `CONFLICT` saat `git merge` / `promote.sh` | Ketik ke Claude: `bantu selesaikan konflik merge`. |
| `env() dipakai di luar config/` / `variabel belum ada di .env.example` (WARN preflight) | Ketik ke Claude: `rapikan konfigurasi env sesuai standar`. |
| `WARN <file> juga diubah di <branch>` | Dua branch mengubah file yang sama. Promosikan satu per satu; branch kedua di-UAT lokal ulang sebelum `ke staging`. |
| `command not found` (`yq`, `claude`) | Tutup lalu buka lagi terminal / Git Bash. |

## 7. Isi folder

| Path | Isi |
|---|---|
| `README.md` | Tentang aplikasi Anda (diisi Claude di F00 setup project). |
| `CLAUDE.md` | Aturan Claude (dibaca otomatis tiap sesi). |
| `PROJECT.yaml` | Daftar aplikasi dan perintah test. |
| `scripts/` | Skrip kerja kit. Rincian: tabel di bawah. |
| `.githooks/` | Secret scan saat commit. |
| `.claude/` | Pengaman Claude Code (blokir push, deploy, commit/merge langsung di `main`/`production`, baca/tulis `.env` berisi secret) + subagen `agents/` (`backend`, `frontend`, `reviewer`) + skill kit `skills/` (`brainstorming-ringkas`, `plan-fitur`, `setup-proyek`; dibaca hanya saat dipakai). |
| `docs/` | Dokumen project Anda (daftar fitur ada di papan GitHub Projects, bukan di sini): `KEPUTUSAN.md` (keputusan/preferensi Anda, dimuat otomatis oleh `CLAUDE.md`), `DEPLOYMENT.md`, `plans/`. |
| `docs/kit/` | Panduan kit: `KIT-GUIDE.md` (panduan ini), `STAGING.md`, `DESAIN.md` (prinsip desain tetap), `3D.md` (khusus project 3D), dan `AXUM.md` (khusus API Axum). Diperbarui `upgrade-kit.sh`; jangan diedit. |
| `apps/` | Kode aplikasi Anda, satu folder per aplikasi (mis. `apps/api`). Dibuat Claude di F00 dan dicatat di `PROJECT.yaml`. |
| `.kit/` | Bahan kit: contoh `PROJECT.yaml` lengkap dan contoh plan + Kontrak API, kerangka API Axum (`.kit/templates/`), test, `CHANGELOG.md`, cara menguji kit di `.kit/README.md`. Bukan bagian aplikasi Anda; boleh diabaikan. |

### Isi `scripts/`

Sehari-hari Anda cukup ingat `dev.sh` (uji lokal). `upgrade-kit.sh` hanya saat upgrade kit. Tiga skrip ditandai "Anda (sekali)" dipakai saat persiapan (bagian 2–4). Sisanya dijalankan Claude lewat kata pemicu atau alur per fitur.

| Skrip | Gunanya | Siapa yang menjalankan |
|---|---|---|
| `dev.sh` | Menyalakan semua aplikasi sekaligus untuk uji lokal (Ctrl+C untuk berhenti). | Anda |
| `upgrade-kit.sh` | Memperbarui kit di project ke versi terbaru (tanpa push). | Anda |
| `install-hooks.sh` | Memasang pemeriksaan otomatis saat commit (secret scan). | Anda (sekali) |
| `preflight.sh` | Cek kesiapan: alat, hooks, `PROJECT.yaml`, konfigurasi env, versi kit. | Anda (sekali), lalu Claude tiap fitur |
| `check-plugins.sh` | Cek plugin Superpowers dan Frontend Design terpasang. | Anda (sekali) |
| `save.sh` | Simpan pekerjaan + langkah berikutnya sebagai commit. | Claude (`checkpoint`, tiap task) |
| `resume.sh` | Ringkasan posisi kerja + fitur aktif (kartu Progress/Review), fitur di Staging yang menunggu rilis, dan fitur berikutnya (To Do teratas). | Claude (`lanjut`, `fitur berikutnya`) |
| `board.sh` | Papan fitur GitHub Projects: `buat` (sekali), `tambah`, `pindah`, `daftar`, `impor` (ROADMAP lama), `sinkron` (dipakai GitHub Actions). | Claude; `sinkron` oleh GitHub Actions |
| `promote.sh` | Merge lokal ke staging atau production, lalu mencetak perintah push. | Claude (`ke staging`, `rilis`) |
| `check.sh` | Test + typecheck (TypeScript, bila ada) + lint + build + test UI Playwright (`e2e`, bila ada) aplikasi yang berubah, sebelum UAT lokal. Browser belum terpasang → test UI dilewati berlabel `belum teruji browser`. Keluaran ringkas (log di `tmp/run/`); plan > ±4 KB diberi peringatan. | Claude |
| `run.sh` | Menjalankan perintah satu aplikasi dari `PROJECT.yaml`, mis. `scripts/run.sh web test`. Bawaan ringkas (hemat token): keluaran utuh di `tmp/run/<app>-<perintah>.log`, layar hanya baris terakhir; `--lengkap` = keluaran utuh. | Claude |
| `VERSION` | Nomor versi kit terpasang (`scripts/VERSION`, tampil di `preflight.sh` dan `resume.sh`). | — (dibaca skrip) |
| `lib/` | Fungsi bersama (`common.sh`), dipakai skrip lain. | — (tidak dijalankan langsung) |
