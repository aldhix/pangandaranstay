#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
assert_exit 0 "install-hooks sukses" -- scripts/install-hooks.sh
assert_eq ".githooks" "$(git config core.hooksPath)" "core.hooksPath = .githooks"
assert_exit 0 "install-hooks idempoten (dijalankan ulang)" -- scripts/install-hooks.sh
assert_eq ".githooks" "$(git config core.hooksPath)" "core.hooksPath tetap .githooks"
finish
