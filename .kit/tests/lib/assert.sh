#!/usr/bin/env bash
# Helper assert sederhana untuk test kit. Di-source oleh .kit/tests/test_*.sh.
# Setiap file test memanggil `finish` di akhir agar ringkasan dan exit code benar.

T_PASS=0
T_FAIL=0
T_NAME="${T_NAME:-$(basename "${BASH_SOURCE[1]:-test}")}"

pass() { T_PASS=$((T_PASS + 1)); printf '  ok   %s\n' "$1"; }
fail() { T_FAIL=$((T_FAIL + 1)); printf '  FAIL %s\n' "$1"; [ -n "${2:-}" ] && printf '       %s\n' "$2"; return 0; }

assert_eq() { # <expected> <actual> <pesan>
  if [ "$1" = "$2" ]; then pass "$3"; else fail "$3" "diharapkan [$1], didapat [$2]"; fi
}

assert_contains() { # <haystack> <needle> <pesan>
  case "$1" in *"$2"*) pass "$3" ;; *) fail "$3" "tidak mengandung [$2] dalam: $(printf '%s' "$1" | head -c 400)" ;; esac
}

assert_not_contains() { # <haystack> <needle> <pesan>
  case "$1" in *"$2"*) fail "$3" "seharusnya tidak mengandung [$2]" ;; *) pass "$3" ;; esac
}

# assert_exit <kode> <pesan> -- <perintah...>
# Menyimpan output gabungan stdout+stderr di $OUT.
assert_exit() {
  local expected="$1" msg="$2"; shift 2
  [ "$1" = "--" ] && shift
  local code=0
  OUT="$("$@" 2>&1)" || code=$?
  if [ "$code" = "$expected" ]; then pass "$msg"; else fail "$msg" "exit diharapkan $expected, didapat $code. Output: $(printf '%s' "$OUT" | head -c 600)"; fi
}

finish() {
  printf '%s: %d ok, %d gagal\n' "$T_NAME" "$T_PASS" "$T_FAIL"
  [ "$T_FAIL" -eq 0 ]
}
