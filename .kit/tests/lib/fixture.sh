#!/usr/bin/env bash
# Membuat repository sementara berisi file kit untuk diuji.
# Pemakaian: source .kit/tests/lib/fixture.sh; make_repo; cd "$REPO"

KIT_SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
FIXTURE_DIRS=()

cleanup_fixtures() {
  local d
  cd / || true
  for d in "${FIXTURE_DIRS[@]}"; do [ -n "$d" ] && rm -rf "$d"; done
}
trap cleanup_fixtures EXIT

# make_repo [--no-commit]
# Hasil: $REPO = path repo baru (branch main, user lokal, satu root commit).
make_repo() {
  REPO="$(mktemp -d "${TMPDIR:-/tmp}/kit-test.XXXXXX")"
  FIXTURE_DIRS+=("$REPO")
  local item
  for item in scripts .githooks .github .claude docs PROJECT.yaml CLAUDE.md .gitignore; do
    [ -e "$KIT_SRC/$item" ] && cp -R "$KIT_SRC/$item" "$REPO/"
  done
  mkdir -p "$REPO/.kit" && cp -R "$KIT_SRC/.kit/templates" "$REPO/.kit/"
  (
    cd "$REPO" || exit 1
    git init -q -b main
    git config user.name "Kit Test"
    git config user.email "kit-test@example.invalid"
    git config commit.gpgsign false
    if [ "${1:-}" != "--no-commit" ]; then
      git add -A
      git commit -q -m "init" --allow-empty
    fi
  )
}
