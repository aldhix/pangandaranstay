#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
scripts/install-hooks.sh >/dev/null
git checkout -q -b feat/demo
export KIT_FORCE_GREP_SCAN=1

# Secret uji disusun saat runtime agar file test ini sendiri tidak memuat secret.
aws="AKIA""ABCDEFGHIJKLMNOP"
pk="-----BEGIN ""PRIVATE KEY-----"
gh="ghp_""$(printf 'a%.0s' $(seq 1 36))"

for s in "$aws" "$pk" "$gh"; do
  printf 'token = "%s"\n' "$s" > config.txt; git add config.txt
  assert_exit 1 "secret uji ditolak (${s:0:6}…)" -- git commit -q -m "wip: cfg"
  git reset -q; rm -f config.txt
done
assert_contains "$OUT" "secret" "pesan penolakan menjelaskan secret"

echo "halo dunia" > biasa.txt; git add biasa.txt
assert_exit 0 "file biasa diterima" -- git commit -q -m "wip: biasa"

unset KIT_FORCE_GREP_SCAN
if command -v gitleaks >/dev/null 2>&1; then
  printf 'aws_access_key_id = %s\naws_secret_access_key = %s\n' "$aws" "wJalrXUtnFEMI/K7MDENG/bPxRfiCYzEXAMPLEKEY9" > creds.ini; git add creds.ini
  assert_exit 1 "gitleaks menolak kredensial uji" -- git commit -q -m "wip: creds"
  git reset -q; rm -f creds.ini
else
  echo "  (lewati: gitleaks tidak terpasang)"
fi
finish
