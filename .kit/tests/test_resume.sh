#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
assert_exit 0 "resume di repo baru sukses" -- scripts/resume.sh
assert_contains "$OUT" "Branch" "menampilkan branch"
assert_contains "$OUT" "BELUM" "hooks belum terpasang dilaporkan"

scripts/install-hooks.sh >/dev/null
git checkout -q -b feat/login
echo 1 > a.txt; scripts/save.sh "langkah satu" "langkah dua: validasi" >/dev/null
echo 2 > b.txt; scripts/save.sh "langkah dua" "langkah tiga: tombol" >/dev/null
echo draft > c.txt
assert_exit 0 "resume di branch kerja sukses" -- scripts/resume.sh
assert_contains "$OUT" "feat/login" "nama branch"
assert_contains "$OUT" "2 commit" "jumlah commit di depan main"
assert_contains "$OUT" "langkah tiga: tombol" "langkah berikutnya dari commit terakhir"
assert_not_contains "$OUT" "langkah dua: validasi" "trailer lama tidak ditampilkan"
assert_contains "$OUT" "c.txt" "file belum di-commit ditampilkan"
assert_contains "$OUT" "JANGAN" "peringatan jangan menghapus"
assert_contains "$OUT" "OK" "hooks terpasang"
lines="$(printf '%s\n' "$OUT" | wc -l)"
[ "$lines" -le 15 ] && pass "ringkasan pendek ($lines baris)" || fail "ringkasan terlalu panjang ($lines baris)"

git checkout -q -- . 2>/dev/null; rm -f c.txt
git checkout -q main
assert_exit 0 "resume di main sukses" -- scripts/resume.sh
assert_contains "$OUT" "feat/login" "branch kerja lain ditampilkan saat di main"

# Di branch ter-deploy: langkah berikutnya dari commit terakhir (mis. setelah promote).
git commit -q --allow-empty -m "merge: x ke main" --trailer "Next: UAT di staging, lalu ketik rilis"
assert_exit 0 "resume di main setelah promote" -- scripts/resume.sh
assert_contains "$OUT" "Langkah berikutnya: UAT di staging, lalu ketik rilis" "langkah berikutnya terbaru"
git branch -f production HEAD
assert_exit 0 "resume di main setelah rilis" -- scripts/resume.sh
assert_contains "$OUT" "Langkah berikutnya: sudah rilis, ketik: fitur berikutnya" "setelah rilis tidak lagi menyuruh rilis"
git branch -D -q production
assert_contains "$(scripts/resume.sh | head -1)" "Lean Vibe Kit v$(cat scripts/VERSION)" "baris pertama resume menampilkan versi kit"
# Papan fitur (gh tiruan): fitur aktif = kartu Progress/Review milik branch ini, berikutnya = To Do teratas.
FAKE_GH="$KIT_SRC/.kit/tests/lib/fake-gh"; export PATH="$FAKE_GH:$PATH"
board_repo() { make_repo; cd "$REPO" || exit 1; export GH_MOCK="$REPO/.ghmock"; mkdir -p "$GH_MOCK"
  echo .ghmock/ >> .git/info/exclude; yq -i '.board.owner = "pemilik" | .board.number = 7' PROJECT.yaml; git commit -qam papan; }
card() { printf 'I%s\t%s\t%s\t%s\t%s\n' "$RANDOM" "$1" "$2" "$3" "$4" >> "$GH_MOCK/items.tsv"; }
make_repo; cd "$REPO" || exit 1
assert_exit 0 "resume tanpa papan tetap sukses" -- scripts/resume.sh
assert_contains "$OUT" "Papan  : belum dibuat" "papan belum dibuat dilaporkan"
board_repo
assert_exit 0 "resume dengan papan kosong" -- scripts/resume.sh
assert_contains "$OUT" "Papan  : kosong" "papan kosong dilaporkan"
card "F00 Setup" Staging "1 jam" feat/F00-setup
card "F01 Auth" Progress "2 jam" feat/F01-auth
card "F02 Layout" Review "1 jam" feat/F02-layout
card "F03 Profil" "To Do" "1 jam" ""
card "F04 Ekspor" "To Do" "2 jam" ""
git checkout -q -b feat/F02-layout; echo b > b.txt; git add -A; git commit -qm "F02 mulai"
assert_exit 0 "resume di branch fitur" -- scripts/resume.sh
assert_contains "$OUT" "Fitur aktif: F02 Layout (Review)" "kartu milik branch ini, bukan Progress pertama"
assert_contains "$OUT" "Di staging, tunggu rilis: F00" "kartu Staging dilaporkan"
assert_contains "$OUT" "Fitur berikutnya: F03 Profil (1 jam)" "To Do teratas"
git checkout -q main
assert_exit 0 "resume di main" -- scripts/resume.sh
assert_contains "$OUT" "Fitur aktif: F01 Auth (Progress)" "tanpa kartu milik branch → Progress pertama"
touch "$GH_MOCK/fail"
assert_exit 0 "resume offline tetap sukses" -- scripts/resume.sh
assert_contains "$OUT" "Papan  : tidak terbaca" "papan tidak terbaca dilaporkan"
rm -f "$GH_MOCK/fail"
# Branch fitur yang sudah dipromosikan dilaporkan (dari commit merge, tanpa ROADMAP).
git checkout -q feat/F02-layout; scripts/promote.sh staging >/dev/null 2>&1
assert_exit 0 "resume di branch fitur yang sudah dipromosikan" -- scripts/resume.sh
assert_contains "$OUT" "sudah di staging, mulai fitur berikutnya dari main" "branch lama dilaporkan sudah di staging"
git checkout -q -b feat/F03-profil main
assert_exit 0 "resume di branch baru (0 commit)" -- scripts/resume.sh
assert_not_contains "$OUT" "sudah di staging" "branch baru tanpa commit tidak dianggap sudah di-merge"
# v1.4.4: fitur Kelola: menunggu `MVP oke` di KEPUTUSAN.
board_repo
card "F01 MVP: Absen" Staging "1 jam" ""
card "F02 Kelola: Kelas" "To Do" "1 jam" ""
assert_exit 0 "resume dengan fitur Kelola berikutnya" -- scripts/resume.sh
assert_contains "$OUT" "F02 Kelola: Kelas (1 jam) (tunggu owner ketik MVP oke)" "Kelola menunggu MVP oke"
echo "- MVP oke 2026-12-07: lanjut fitur Kelola." >> docs/KEPUTUSAN.md; git commit -qam kep
assert_exit 0 "resume setelah MVP oke" -- scripts/resume.sh
assert_not_contains "$OUT" "tunggu owner ketik MVP oke" "setelah MVP oke tidak menunggu lagi"
finish
