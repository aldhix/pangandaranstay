#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
scripts/install-hooks.sh >/dev/null

echo x > a.txt
assert_exit 2 "save di main ditolak" -- scripts/save.sh "tambah a"
assert_contains "$OUT" "main" "pesan menyebut main"
git checkout -q -b production
assert_exit 2 "save di production ditolak" -- scripts/save.sh "tambah a"
git checkout -q main; git branch -q -D production

git checkout -q -b feat/login
assert_exit 2 "tanpa ringkasan ditolak" -- scripts/save.sh
before="$(git rev-list --count HEAD)"
assert_exit 0 "save di branch kerja → commit dibuat" -- scripts/save.sh "tambah a" "buat form login"
assert_eq "$((before + 1))" "$(git rev-list --count HEAD)" "tepat satu commit baru"
assert_eq "wip: tambah a" "$(git log -1 --format=%s)" "format pesan commit"
assert_eq "buat form login" "$(git log -1 --format='%(trailers:key=Next,valueonly)' | sed '/^$/d')" "trailer Next tersimpan"
assert_eq "" "$(git status --porcelain)" "working tree bersih"

assert_exit 0 "tidak ada perubahan → tidak membuat commit" -- scripts/save.sh "kosong"
assert_contains "$OUT" "Tidak ada perubahan" "pesan tidak ada perubahan"
assert_eq "$((before + 1))" "$(git rev-list --count HEAD)" "jumlah commit tetap"

echo "aws=AKIAABCDEFGHIJKLMNOP" > rahasia.txt
assert_exit 1 "secret tetap diblokir hook" -- env KIT_FORCE_GREP_SCAN=1 scripts/save.sh "rahasia"

# Simpan file tertentu saja; file lain tetap belum di-commit. Daftar file ditampilkan.
git rm -q --cached rahasia.txt 2>/dev/null; rm -f rahasia.txt
echo r > roadmap.txt; echo kode > kode.txt
assert_exit 0 "save dengan daftar file" -- scripts/save.sh "roadmap" "lanjut kode" roadmap.txt
assert_contains "$OUT" "roadmap.txt" "file yang disimpan ditampilkan"
assert_eq "roadmap.txt" "$(git show --name-only --format= HEAD)" "hanya file yang disebut ikut commit"
assert_contains "$(git status --porcelain)" "kode.txt" "file lain tetap belum di-commit"
rm -f kode.txt
finish
