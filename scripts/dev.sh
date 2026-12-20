#!/usr/bin/env bash
# Satu perintah untuk UAT lokal: menyalakan semua aplikasi sekaligus.
# Pemakaian: scripts/dev.sh            → semua app aktif yang punya commands.dev
#            scripts/dev.sh api web    → hanya app tersebut
# Output tiap app diberi label [id]. Ctrl+C menghentikan semua.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"
require_yq_v4
ROOT="$(kit_root)"; REG="$ROOT/PROJECT.yaml"
[ -f "$REG" ] || die "PROJECT.yaml tidak ditemukan di $ROOT" 2

all="$("$YQ" '.apps[] | select(.status == "active" and .commands.dev) | .id' "$REG")"
if [ $# -gt 0 ]; then
  ids=("$@")
  for id in "${ids[@]}"; do
    printf '%s\n' "$all" | grep -qx -- "$id" || die "app '$id' tidak punya commands.dev. Tersedia: $(echo $all)" 2
  done
else
  mapfile -t ids < <(printf '%s\n' "$all" | sed '/^$/d')
fi
[ ${#ids[@]} -gt 0 ] || die "belum ada app dengan commands.dev di PROJECT.yaml (mis. dev: php artisan serve)" 2

set -m   # tiap app punya process group sendiri agar bisa dihentikan bersama
pids=()
stop() { trap - INT TERM; for p in "${pids[@]}"; do kill -TERM -- "-$p" 2>/dev/null; done; wait 2>/dev/null; exit 130; }
trap stop INT TERM

for id in "${ids[@]}"; do
  export APP="$id"
  path="$("$YQ" '.apps[] | select(.id == strenv(APP)) | .path' "$REG")"
  cmd="$("$YQ" '.apps[] | select(.id == strenv(APP)) | .commands.dev' "$REG")"
  [ -d "$ROOT/$path" ] || die "path '$path' untuk '$id' tidak ada" 2
  echo "▶ [$id] $cmd (di $path)"
  ( cd "$ROOT/$path" && bash -c "$cmd" 2>&1 | sed -u "s/^/[$id] /" ) &
  pids+=("$!")
done
echo "Semua app jalan. Hentikan dengan Ctrl+C."
wait
