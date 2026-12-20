#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
source scripts/lib/common.sh

assert_eq "production" "$(default_branch)" "default_branch bawaan = production"
assert_eq "main" "$(staging_branch)" "staging_branch bawaan = main"
"$YQ" -i '.project.default_branch = "trunk"' PROJECT.yaml
assert_eq "trunk" "$(default_branch)" "default_branch mengikuti PROJECT.yaml"

# yq palsu (meniru versi Python) harus ditolak
fake="$(mktemp -d)"; FIXTURE_DIRS+=("$fake")
printf '#!/bin/sh\necho "yq 3.2.3"\n' > "$fake/yq"; chmod +x "$fake/yq"
assert_exit 2 "require_yq_v4 menolak yq versi Python" -- env KIT_YQ="$fake/yq" bash -c 'source scripts/lib/common.sh; require_yq_v4'
assert_contains "$OUT" "mikefarah" "pesan penolakan memberi petunjuk instalasi"
assert_exit 0 "require_yq_v4 menerima yq v4" -- bash -c 'source scripts/lib/common.sh; require_yq_v4'
# Tanpa PROJECT.yaml → fallback pola bawaan
rm PROJECT.yaml
assert_eq "production" "$(default_branch)" "fallback default_branch = production"
assert_eq "main" "$(staging_branch)" "fallback staging_branch = main"
finish
