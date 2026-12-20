#!/usr/bin/env bash
# Sandbox simulasi: sesi putus di tengah fitur.
# Pemakaian: .kit/tests/sim/setup-sim.sh <folder-baru>
# Hasil: repo latihan dengan aplikasi mini "demo", branch feat/kali berisi 1 commit tersimpan
# (Langkah berikutnya: "tambah fungsi kali") dan 1 perubahan BELUM di-commit di apps/demo/calc.sh.
set -euo pipefail
DIR="${1:-}"
[ -n "$DIR" ] || { echo "Pemakaian: .kit/tests/sim/setup-sim.sh <folder-baru>" >&2; exit 2; }
[ -e "$DIR" ] && { echo "folder '$DIR' sudah ada; pilih folder baru" >&2; exit 2; }
KIT="$(cd "$(dirname "$0")/../../.." && pwd)"
mkdir -p "$DIR"; DIR="$(cd "$DIR" && pwd)"
for item in scripts .githooks .claude docs CLAUDE.md .gitignore .gitattributes; do
  cp -R "$KIT/$item" "$DIR/"
done
cd "$DIR"
git init -q -b main
git config user.name "Sim Owner"; git config user.email "sim@example.invalid"; git config commit.gpgsign false

mkdir -p apps/demo
cat > apps/demo/calc.sh <<'SH'
#!/usr/bin/env bash
tambah() { echo $(( $1 + $2 )); }
SH
cat > apps/demo/test.sh <<'SH'
#!/usr/bin/env bash
# Gagal bila calc.sh error atau fungsi yang diharapkan belum ada.
bash -n ./calc.sh || { echo "FAIL calc.sh: ada error sintaks"; exit 1; }
source ./calc.sh
fail=0
check() { # <fungsi> <argumen> <harapan>
  if ! declare -F "$1" >/dev/null; then echo "FAIL $1: fungsi belum ada"; fail=1; return; fi
  local got; got="$($1 $2)"
  if [ "$got" = "$3" ]; then echo "ok   $1 $2"; else echo "FAIL $1 $2: harap $3, dapat $got"; fail=1; fi
}
check tambah "2 3" 5
check kurang "5 3" 2
check kali   "4 3" 12
exit $fail
SH
chmod +x apps/demo/*.sh
cat > PROJECT.yaml <<'YAML'
schema_version: 1
project: { id: sim-demo, name: Sandbox Simulasi, mode: new, default_branch: main, staging_branch: staging }
toolkit: { kit_version: "1.0.0" }
apps:
  - id: demo
    path: apps/demo
    type: library
    status: active
    commands: { test: "./test.sh" }
YAML
git add -A; git commit -q -m "init sandbox"
git config core.hooksPath .githooks

git checkout -q -b feat/kali
echo 'kurang() { echo $(( $1 - $2 )); }' >> apps/demo/calc.sh
KIT_FORCE_GREP_SCAN=1 scripts/save.sh "tambah fungsi kurang" "tambah fungsi kali (kali 4 3 = 12)" >/dev/null 2>&1
echo 'kali() { echo $(( $1 * $2 ))' >> apps/demo/calc.sh   # sengaja belum selesai (kurang "}")
echo "Sandbox siap: $DIR"
