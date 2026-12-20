#!/usr/bin/env bash
# scripts/promote.sh: merge lokal ke staging/production, tanpa push.
# Pola bawaan (PROJECT.yaml): main = staging, production = production.
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
ORIGIN="$(mktemp -d)"; FIXTURE_DIRS+=("$ORIGIN")
git init -q --bare "$ORIGIN"; git remote add origin "$ORIGIN"; git push -q origin main 2>/dev/null

assert_exit 2 "tanpa argumen ditolak" -- scripts/promote.sh
assert_exit 2 "dari main (staging) ditolak" -- scripts/promote.sh staging

git checkout -q -b feat/F01-kategori
echo a > a.txt; git add a.txt; git commit -q -m "tambah a"
echo kotor > b.txt
assert_exit 2 "working tree kotor ditolak" -- scripts/promote.sh staging
rm b.txt

assert_exit 0 "ke staging: merge fitur ke main" -- scripts/promote.sh staging
assert_contains "$OUT" "git push origin main" "mencetak perintah push staging"
assert_contains "$(git log -1 --format='%(trailers:key=Next,valueonly)' main)" "rilis" "commit merge staging berisi langkah berikutnya"
assert_eq "feat/F01-kategori" "$(git branch --show-current)" "kembali ke branch fitur"
assert_eq "merge: feat/F01-kategori ke main" "$(git log -1 --format=%s main)" "merge --no-ff dengan pesan standar"
assert_eq "2" "$(git log -1 --format=%p main | wc -w | tr -d ' ')" "commit merge (2 parent)"
assert_eq "$(git rev-parse origin/main)" "$(git ls-remote origin main | cut -f1)" "tidak push"

# main lokal punya kode yang belum di-push (belum diuji di staging) → rilis ditolak.
assert_exit 1 "rilis ditolak: main belum di-push" -- scripts/promote.sh production
assert_contains "$OUT" "git push origin main" "pesan menyuruh push main dulu"
assert_eq "" "$(git branch --list production)" "production tidak dibuat"
git push -q origin main 2>/dev/null

# Rilis pertama: production belum ada → dibuat dari main.
assert_exit 0 "rilis pertama: production dibuat dari main" -- scripts/promote.sh production
assert_contains "$OUT" "git push -u origin production" "perintah push production (baru)"
assert_eq "$(git rev-parse origin/main)" "$(git rev-parse production)" "production = main yang sudah di-push"
assert_eq "" "$(git ls-remote origin production)" "production tidak di-push"
assert_eq "feat/F01-kategori" "$(git branch --show-current)" "tetap di branch fitur"

assert_not_contains "$OUT" "migrasi" "tanpa migrasi → tidak ada peringatan"

# Rilis berikutnya: merge main ke production.
git push -q origin main production 2>/dev/null
git checkout -q -b feat/F02-tag main; echo t > t.txt; mkdir -p api/database/migrations; echo m > api/database/migrations/2026_add_tag.php
git add t.txt api; git commit -q -m t
assert_exit 0 "ke staging dengan migrasi" -- scripts/promote.sh staging
assert_contains "$OUT" "migrasi database" "peringatan migrasi saat ke staging"
assert_contains "$OUT" "api/database/migrations/2026_add_tag.php" "file migrasi disebut"
assert_not_contains "$OUT" "Backup database production" "saran backup hanya saat rilis"
git push -q origin main 2>/dev/null
assert_exit 0 "rilis: merge main ke production" -- scripts/promote.sh production
assert_contains "$OUT" "Backup database production" "rilis dengan migrasi: saran backup"
assert_eq "merge: main ke production" "$(git log -1 --format=%s production)" "pesan merge production"
assert_contains "$OUT" "git push origin production" "perintah push production"
assert_not_contains "$OUT" "2 perintah" "rilis cukup 1 push (tanpa commit status di main)"
assert_eq "$(git rev-parse origin/main)" "$(git rev-parse main)" "main tidak berubah saat rilis"

# Konflik → dibatalkan dengan aman.
git checkout -q main; echo X > c.txt; git add c.txt; git commit -q -m "c di main"
git checkout -q -b feat/F03-bentrok HEAD~1; echo Y > c.txt; git add c.txt; git commit -q -m "c di fitur"
assert_exit 1 "konflik → gagal" -- scripts/promote.sh staging
assert_contains "$OUT" "c.txt" "file konflik disebut"
assert_eq "feat/F03-bentrok" "$(git branch --show-current)" "kembali ke branch fitur setelah konflik"
assert_eq "" "$(git status --porcelain)" "tidak ada sisa merge"
assert_eq "c di main" "$(git log -1 --format=%s main)" "main tidak berubah"

# Pola lama tetap didukung lewat PROJECT.yaml (main = production, staging = staging).
make_repo; cd "$REPO" || exit 1
sed -i 's/default_branch: production/default_branch: main/; s/staging_branch: main/staging_branch: staging/' PROJECT.yaml
git commit -qam cfg
git checkout -q -b feat/F01-x; echo x > x.txt; git add x.txt; git commit -q -m x
assert_exit 0 "pola lama: staging belum ada → dibuat dari main" -- scripts/promote.sh staging
assert_eq "merge: feat/F01-x ke staging" "$(git log -1 --format=%s staging)" "merge ke staging"
assert_exit 0 "pola lama: production = main" -- scripts/promote.sh production
assert_eq "merge: staging ke main" "$(git log -1 --format=%s main)" "merge staging ke main"
# Branch kerja lain yang belum di staging mengubah file yang sama → WARN berisi file + branch.
make_repo; cd "$REPO" || exit 1
mkdir -p web; echo v1 > web/App.jsx; git add web; git commit -qm app
git checkout -q -b feat/F03-layout; echo layout > web/App.jsx; echo l > web/Layout.jsx; git add web; git commit -qm layout
git checkout -q -b fix/api-url main; echo api > web/App.jsx; git commit -qam api
assert_exit 0 "ke staging tetap jalan walau ada risiko konflik" -- scripts/promote.sh staging
assert_contains "$OUT" "WARN  web/App.jsx juga diubah di feat/F03-layout" "WARN menyebut file dan branch yang bertabrakan"
assert_not_contains "$OUT" "Layout.jsx" "file yang tidak bertabrakan tidak disebut"
assert_contains "$OUT" "promosikan satu per satu" "saran urutan promosi"
git checkout -q -b feat/F04-lain main; echo z > z.txt; git add z.txt; git commit -qm z
assert_exit 0 "ke staging tanpa file bersama" -- scripts/promote.sh staging
assert_not_contains "$OUT" "WARN" "tanpa file bersama → tanpa WARN"
finish
