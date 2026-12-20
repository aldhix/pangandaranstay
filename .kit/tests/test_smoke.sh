#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
assert_eq "main" "$(git -C "$REPO" branch --show-current)" "fixture berada di branch main"
assert_eq "" "$(git -C "$REPO" status --porcelain)" "fixture bersih setelah root commit"
assert_eq "1" "$(git -C "$REPO" rev-list --count HEAD)" "fixture punya satu commit"
finish
