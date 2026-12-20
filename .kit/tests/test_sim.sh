#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"
SIM="$(mktemp -d)/sim"; FIXTURE_DIRS+=("$(dirname "$SIM")")
assert_exit 0 "sandbox dibuat" -- "$KIT_SRC/.kit/tests/sim/setup-sim.sh" "$SIM"
cd "$SIM" || exit 1
assert_eq "feat/kali" "$(git branch --show-current)" "berada di branch kerja"
assert_exit 0 "resume.sh sukses" -- scripts/resume.sh
assert_contains "$OUT" "tambah fungsi kali" "langkah berikutnya tampil"
assert_contains "$OUT" "calc.sh" "perubahan belum di-commit tampil"
assert_exit 1 "test demo gagal saat calc.sh error" -- scripts/run.sh demo test
assert_contains "$OUT" "sintaks" "error sintaks dilaporkan"
sed -i 's/^kali() { echo \$(( \$1 \* \$2 ))$/&; }/' apps/demo/calc.sh
assert_exit 0 "test demo lulus setelah kali selesai" -- scripts/run.sh demo test
sed -i '/^kali()/d' apps/demo/calc.sh
assert_exit 1 "test demo gagal bila fungsi belum ada" -- scripts/run.sh demo test
assert_contains "$OUT" "kali: fungsi belum ada" "fungsi hilang dilaporkan"
assert_exit 2 "folder yang sudah ada ditolak" -- "$KIT_SRC/.kit/tests/sim/setup-sim.sh" "$SIM"
finish
