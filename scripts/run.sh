#!/usr/bin/env bash
# Menjalankan perintah aplikasi yang didefinisikan di PROJECT.yaml.
# Pemakaian: scripts/run.sh [--lengkap] <app-id> <command>     contoh: scripts/run.sh web test
# Perintah dijalankan dari apps[].path. Exit code perintah diteruskan.
# Bawaan ringkas (hemat token, v1.5.0): keluaran utuh ke tmp/run/<app>-<command>.log; layar hanya 3 baris
# terakhir bila lulus, atau 40 baris terakhir bila gagal (jumlah: LEAN_TAIL). --lengkap: keluaran utuh di layar.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

usage() {
  echo "Pemakaian: scripts/run.sh [--lengkap] <app-id> <command>" >&2
  echo "Contoh:    scripts/run.sh web test" >&2
  exit 2
}

FULL=0
case "${1:-}" in --lengkap) FULL=1; shift ;; esac
[ $# -eq 2 ] || usage
APP="$1"; CMD="$2"
require_yq_v4
ROOT="$(kit_root)"
REG="$ROOT/PROJECT.yaml"
[ -f "$REG" ] || die "PROJECT.yaml tidak ditemukan di $ROOT" 2

export APP CMD
app_path="$("$YQ" '.apps[] | select(.id == strenv(APP)) | .path' "$REG")"
if [ -z "$app_path" ] || [ "$app_path" = "null" ]; then
  ids="$("$YQ" '[.apps[].id] | join(", ")' "$REG")"
  die "aplikasi '$APP' tidak ada di PROJECT.yaml. Aplikasi terdaftar: ${ids:-(belum ada)}" 2
fi

cmd="$("$YQ" '.apps[] | select(.id == strenv(APP)) | .commands[strenv(CMD)] // ""' "$REG")"
if [ -z "$cmd" ] || [ "$cmd" = "null" ]; then
  avail="$("$YQ" '.apps[] | select(.id == strenv(APP)) | .commands | keys | join(", ")' "$REG")"
  die "perintah '$CMD' tidak didefinisikan untuk '$APP'. Tersedia: ${avail}" 2
fi

dir="$ROOT/$app_path"
[ -d "$dir" ] || die "path aplikasi '$app_path' untuk '$APP' tidak ada" 2

cd "$dir" || die "tidak bisa masuk ke $dir" 2
echo "▶ [$APP] $CMD: $cmd (di $app_path)" >&2
[ "$FULL" -eq 0 ] || { bash -c "$cmd"; exit $?; }
run_quiet "$ROOT/tmp/run/$APP-$CMD.log" "$cmd"
