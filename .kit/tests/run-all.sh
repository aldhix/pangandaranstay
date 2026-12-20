#!/usr/bin/env bash
# Menjalankan semua test kit. Exit non-zero jika ada yang gagal.
# Pemakaian: .kit/tests/run-all.sh [pola]   contoh: .kit/tests/run-all.sh hook
set -u
cd "$(dirname "$0")" || exit 1
pattern="${1:-}"
files=0; failed=0; failed_list=()
for t in test_*.sh; do
  [ -e "$t" ] || continue
  case "$t" in *"$pattern"*) ;; *) continue ;; esac
  files=$((files + 1))
  echo "== $t"
  if ! bash "$t"; then failed=$((failed + 1)); failed_list+=("$t"); fi
done
echo
# Info saja (tidak memengaruhi hasil test): plugin Claude Code di komputer ini.
../../scripts/check-plugins.sh || true
echo
if [ "$failed" -eq 0 ]; then
  echo "SEMUA LULUS: $files file test"
else
  echo "GAGAL: $failed dari $files file test: ${failed_list[*]}"
  exit 1
fi
