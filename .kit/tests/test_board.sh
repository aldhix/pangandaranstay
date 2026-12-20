#!/usr/bin/env bash
# scripts/board.sh: papan fitur GitHub Projects, diuji dengan gh tiruan (tanpa internet).
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"
FAKE_GH="$KIT_SRC/.kit/tests/lib/fake-gh"

make_repo
cd "$REPO" || exit 1
export GH_MOCK="$REPO/.ghmock"; mkdir -p "$GH_MOCK"; echo .ghmock/ >> .git/info/exclude
export PATH="$FAKE_GH:$PATH"
unset GITHUB_ACTIONS GITHUB_REF_NAME GH_TOKEN GITHUB_TOKEN BOARD_OWNER BOARD_NUMBER
cards() { cut -f2- "$GH_MOCK/items.tsv"; }

assert_exit 3 "papan belum dibuat → pesan jelas" -- scripts/board.sh daftar
assert_contains "$OUT" "scripts/board.sh buat" "petunjuk buat papan"

git remote add origin https://github.com/pemilik/contoh.git
assert_exit 0 "buat papan" -- scripts/board.sh buat
assert_eq "pemilik" "$(yq '.board.owner' PROJECT.yaml)" "owner dicatat di PROJECT.yaml"
assert_eq "7" "$(yq '.board.number' PROJECT.yaml)" "nomor papan dicatat di PROJECT.yaml"
assert_contains "$(cat "$GH_MOCK/log")" 'name:"To Do"' "kolom To Do dibuat"
assert_contains "$(cat "$GH_MOCK/log")" 'name:"Staging"' "kolom Staging dibuat"
assert_contains "$(cat "$GH_MOCK/log")" "project link 7 --owner pemilik --repo pemilik/contoh" "papan ditautkan ke repo"
assert_contains "$OUT" "Layout: Board" "petunjuk tampilan Board untuk owner"
assert_exit 2 "buat dua kali ditolak" -- scripts/board.sh buat

assert_exit 0 "tambah kartu ke To Do" -- scripts/board.sh tambah F01 "MVP: Auth (PRD §3.1)" "±2 jam" todo
assert_eq "F01 MVP: Auth (PRD §3.1)	To Do	±2 jam	" "$(cards | sed -n 1p)" "kartu F01 di To Do dengan estimasi"
scripts/board.sh tambah F02 "Kelola: Laporan" "±3 jam" >/dev/null
assert_eq "Backlog" "$(cards | sed -n 2p | cut -f2)" "kolom bawaan = Backlog"
assert_exit 2 "No ganda ditolak" -- scripts/board.sh tambah F01 "Lagi" "1 jam"
assert_exit 2 "No tanpa F ditolak" -- scripts/board.sh tambah 3 "X" "1 jam"
assert_exit 2 "kolom salah ditolak" -- scripts/board.sh tambah F03 "X" "1 jam" Selesai

assert_exit 0 "pindah ke Progress + branch" -- scripts/board.sh pindah F01 progress feat/F01-auth
assert_eq "F01 MVP: Auth (PRD §3.1)	Progress	±2 jam	feat/F01-auth" "$(cards | sed -n 1p)" "kolom + branch terisi"
assert_exit 0 "pindah ke Review (branch tetap)" -- scripts/board.sh pindah F01 Review
assert_eq "feat/F01-auth" "$(cards | sed -n 1p | cut -f4)" "branch tidak hilang"
assert_exit 2 "pindah kartu yang tidak ada" -- scripts/board.sh pindah F09 Review

assert_exit 0 "daftar semua" -- scripts/board.sh daftar
assert_eq "Review	F01 MVP: Auth (PRD §3.1)	±2 jam	feat/F01-auth" "$(printf '%s\n' "$OUT" | sed -n 1p)" "format daftar"
assert_exit 0 "daftar satu kolom" -- scripts/board.sh daftar backlog
assert_eq "Backlog	F02 Kelola: Laporan	±3 jam	" "$OUT" "hanya kolom Backlog"

touch "$GH_MOCK/fail"
assert_exit 1 "offline → gagal dengan petunjuk" -- scripts/board.sh daftar
assert_contains "$OUT" "gh auth refresh -s project" "petunjuk izin project"
rm -f "$GH_MOCK/fail"

# Impor ROADMAP lama: status → kolom, batal ditandai, kartu yang sudah ada dilewati.
cat >> docs/ROADMAP.md <<'T'
| F01 | MVP: Auth (PRD §3.1) | ±2 jam | UAT lokal | feat/F01-auth |
| F03 | Profil | ±1 jam | sedang | feat/F03-profil |
| F04 | Ekspor | ±1 jam | belum | - |
| F05 | Chat | ±4 jam | batal | - |
| F06 | Absen | ±2 jam | rilis | feat/F06-absen |
| F07 | Rapor | ±2 jam | staging | feat/F07-rapor |
T
assert_exit 0 "impor ROADMAP" -- scripts/board.sh impor
assert_contains "$OUT" "lewati F01" "kartu yang sudah ada dilewati"
assert_contains "$OUT" "5 kartu diimpor" "jumlah kartu diimpor"
assert_eq "F03 Profil	Progress	±1 jam	feat/F03-profil" "$(cards | grep '^F03')" "sedang → Progress"
assert_eq "F04 Ekspor	To Do	±1 jam	" "$(cards | grep '^F04')" "belum → To Do, branch - dikosongkan"
assert_eq "F05 Chat (batal)	Done	±4 jam	" "$(cards | grep '^F05')" "batal → Done + ditandai"
assert_eq "Done" "$(cards | grep '^F06' | cut -f2)" "rilis → Done"
assert_eq "Staging" "$(cards | grep '^F07' | cut -f2)" "staging → Staging"

# Sinkron (GitHub Actions): commit merge di rentang push → kartu pindah.
git commit -qam "awal"; base="$(git rev-parse HEAD)"
git checkout -q -b feat/F01-auth; echo a > a.txt; git add a.txt; git commit -qm a
git checkout -q main; git merge -q --no-ff feat/F01-auth -m "merge: feat/F01-auth ke main"
git commit -q --allow-empty -m "Merge pull request #3 from pemilik/feat/F03-profil"
export GITHUB_ACTIONS=true GITHUB_REF_NAME=main
assert_exit 0 "sinkron tanpa token → peringatan, tidak gagal" -- scripts/board.sh sinkron "$base" HEAD
assert_contains "$OUT" "PROJECT_TOKEN" "peringatan token"
assert_eq "Review" "$(cards | grep '^F01' | cut -f2)" "tanpa token kartu tidak berubah"
export GH_TOKEN=rahasia-tiruan
assert_exit 0 "sinkron push main" -- scripts/board.sh sinkron "$base" HEAD
assert_eq "Staging" "$(cards | grep '^F01' | cut -f2)" "merge promote.sh → Staging"
assert_eq "Staging" "$(cards | grep '^F03' | cut -f2)" "merge PR GitHub → Staging"
assert_eq "To Do" "$(cards | grep '^F04' | cut -f2)" "kartu lain tidak berubah"
git branch -q production "$base"; git checkout -q production
git merge -q --no-ff main -m "merge: main ke production"
export GITHUB_REF_NAME=production
assert_exit 0 "sinkron push production (push pertama, sebelum = nol)" -- scripts/board.sh sinkron 0000000000000000000000000000000000000000 HEAD
assert_eq "Done" "$(cards | grep '^F01' | cut -f2)" "rilis → Done"
assert_eq "Done" "$(cards | grep '^F03' | cut -f2)" "rilis F03 → Done"
assert_eq "Staging" "$(cards | grep '^F07' | cut -f2)" "fitur yang belum di-merge tetap"
export GITHUB_REF_NAME=feat/x
assert_exit 0 "sinkron di branch lain → tidak mengubah" -- scripts/board.sh sinkron "$base" HEAD
assert_contains "$OUT" "tidak diubah" "pesan dilewati"
unset GITHUB_ACTIONS GITHUB_REF_NAME GH_TOKEN

# Upgrade project lama: buat papan → ROADMAP lama ikut diimpor lalu dihapus (git rm).
make_repo; cd "$REPO" || exit 1
export GH_MOCK="$REPO/.ghmock"; mkdir -p "$GH_MOCK"; echo .ghmock/ >> .git/info/exclude
printf '| No | Fitur | Estimasi | Status | Branch |\n|---|---|---|---|---|\n| F01 | Login | 2 jam | rilis | feat/F01-login |\n| F02 | Profil | 1 jam | belum | - |\n' > docs/ROADMAP.md
git add -A; git commit -qm roadmap; git checkout -q -b chore/upgrade-kit
assert_exit 0 "buat papan di project lama" -- scripts/board.sh buat
assert_contains "$OUT" "2 kartu diimpor" "ROADMAP lama diimpor"
assert_eq "F02 Profil	To Do	1 jam	" "$(cut -f2- "$GH_MOCK/items.tsv" | sed -n 2p)" "status belum → To Do"
assert_eq "D  docs/ROADMAP.md" "$(git status --porcelain docs/ROADMAP.md)" "docs/ROADMAP.md dihapus (siap disimpan)"
assert_contains "$OUT" "scripts/save.sh" "petunjuk simpan"

finish
