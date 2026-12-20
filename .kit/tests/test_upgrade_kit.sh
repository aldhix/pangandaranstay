#!/usr/bin/env bash
# scripts/upgrade-kit.sh: upgrade kit di project dengan satu perintah (tanpa push, PROJECT.yaml tidak ditimpa).
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"
YQ="${KIT_YQ:-yq}"
export KIT_CLAUDE_HOME="$(mktemp -d)"; FIXTURE_DIRS+=("$KIT_CLAUDE_HOME")

# Kit "terbaru" (versi 9.9.9).
make_repo; KIT="$REPO"
( cd "$KIT" && echo "9.9.9" > scripts/VERSION && echo "# aturan baru" >> CLAUDE.md && echo "baru" > docs/kit/STAGING.md && echo "panduan baru" > docs/kit/KIT-GUIDE.md \
  && git add -A && git commit -qm "kit 9.9.9" )

# Project lama yang memakai kit.
make_repo; P="$REPO"; cd "$P" || exit 1
mkdir -p apps/api && touch apps/api/.gitkeep
cat > PROJECT.yaml <<'YAML'
# Contoh lengkap: templates/PROJECT.example.yaml
schema_version: 1
project: { id: toko, name: Toko, mode: new, default_branch: production, staging_branch: main }
toolkit: { kit_version: "1.0.2" }
apps:
  - { id: api, path: apps/api, type: api, status: active, commands: { test: "true" } }
YAML
echo "| F01 | Login | 2 jam | rilis | feat/F01-login |" >> docs/ROADMAP.md
rm docs/KEPUTUSAN.md
# Lokasi lama panduan kit (≤ v1.1.2).
echo lama > docs/STAGING.md; echo lama > docs/KIT-GUIDE.md
mkdir -p templates && echo lama > templates/PROJECT.example.yaml
echo "1.0.2" > scripts/VERSION
echo lama > scripts/lib/roadmap.sh
# Project lama tanpa subagen kit, tapi punya subagen buatan sendiri.
rm -rf .claude/agents; mkdir -p .claude/agents && echo "punya project" > .claude/agents/dba.md
rm -rf .claude/skills; mkdir -p .claude/skills/milik-project && echo "punya project" > .claude/skills/milik-project/SKILL.md
# settings.json lama: deny `.env.*` (ikut memblokir .env.example) + aturan buatan project sendiri.
"$YQ" -i -p=json -o=json '.permissions.deny = ["Bash(git push *)", "Bash(rm -rf /*)", "Read(./.env)", "Read(./.env.*)"]' .claude/settings.json
git add -A && git commit -qm "project"
scripts/install-hooks.sh >/dev/null

assert_exit 2 "dijalankan dari folder kit sendiri ditolak" -- bash -c "cd '$KIT' && scripts/upgrade-kit.sh '$KIT'"
echo kotor > kotor.txt
assert_exit 2 "working tree kotor ditolak" -- scripts/upgrade-kit.sh "$KIT"
rm kotor.txt

assert_exit 2 "tanpa argumen & lokasi kit belum diketahui → ditolak dengan petunjuk" -- scripts/upgrade-kit.sh
assert_contains "$OUT" "folder-kit" "petunjuk lokasi kit"
assert_not_contains "$(grep -rn 'projects' scripts .githooks .claude)" "projects" "tidak ada path ~/projects yang di-hardcode"
assert_exit 0 "upgrade berhasil (skrip dari folder kit, project di path mana pun)" -- "$KIT/scripts/upgrade-kit.sh"
assert_contains "$OUT" "v1.0.2 → v9.9.9" "versi lama dibaca dari project, bukan dari kit"
assert_eq "$(cd "$KIT" && pwd -P)" "$(git config lean.kitPath)" "lokasi kit diingat (lokal, tidak di-commit)"
assert_eq "chore/upgrade-kit-9.9.9" "$(git branch --show-current)" "branch upgrade dibuat"
assert_eq "chore: upgrade kit ke v9.9.9" "$(git log -1 --format=%s)" "commit upgrade"
assert_eq "main" "$(git log -1 --format=%D HEAD~1 | grep -o main)" "branch dibuat dari branch staging"
assert_eq "9.9.9" "$(cat scripts/VERSION)" "scripts/ diperbarui"
assert_eq "1" "$([ ! -e scripts/lib/roadmap.sh ] && echo 1)" "skrip lama roadmap.sh dihapus"
assert_contains "$(cat CLAUDE.md)" "# aturan baru" "CLAUDE.md kit diperbarui"
assert_eq "baru" "$(cat docs/kit/STAGING.md)" "docs/kit/STAGING.md diperbarui"
assert_eq "panduan baru" "$(cat docs/kit/KIT-GUIDE.md)" "docs/kit/KIT-GUIDE.md diperbarui"
assert_eq "1" "$([ -f docs/kit/DESAIN.md ] && echo 1)" "docs/kit/DESAIN.md ikut tersalin"
assert_eq "1" "$([ ! -e docs/STAGING.md ] && [ ! -e docs/KIT-GUIDE.md ] && echo 1)" "salinan panduan lama di docs/ dihapus"
assert_eq "1" "$([ -f .kit/templates/PROJECT.example.yaml ] && echo 1)" "contoh PROJECT.yaml di .kit/templates/"
assert_eq "1" "$([ -f .claude/agents/backend.md ] && [ -f .claude/agents/frontend.md ] && [ -f .claude/agents/reviewer.md ] && echo 1)" "subagen kit disalin ke .claude/agents/"
assert_eq "punya project" "$(cat .claude/agents/dba.md)" "subagen buatan project tidak disentuh"
assert_eq "1" "$([ -f .claude/skills/plan-fitur/SKILL.md ] && [ -f .claude/skills/brainstorming-ringkas/SKILL.md ] && [ -f .claude/skills/setup-proyek/SKILL.md ] && echo 1)" "skill kit disalin ke .claude/skills/"
assert_eq "punya project" "$(cat .claude/skills/milik-project/SKILL.md)" "skill buatan project tidak disentuh"
S="$(cat .claude/settings.json)"
assert_not_contains "$S" '"Read(./.env.*)"' "aturan lama .env.* dihapus (.env.example boleh)"
assert_contains "$S" '"Read(.env.local)"' "aturan .env spesifik dari kit ditambahkan"
assert_contains "$S" '"Bash(rm -rf /*)"' "aturan buatan project tetap ada"
assert_contains "$S" '"PreToolUse"' "bagian lain settings.json tetap ada"
assert_contains "$(cat docs/ROADMAP.md)" "F01 | Login" "ROADMAP project tidak ditimpa"
assert_eq "$(cat "$KIT/.github/workflows/papan.yml")" "$(cat .github/workflows/papan.yml)" "workflow papan fitur disalin"
assert_contains "$OUT" "buat papan" "papan belum ada → langkah buat papan disebut"
assert_eq "1" "$([ ! -e templates ] && echo 1)" "templates/ lama (hanya file kit) dihapus"
assert_contains "$(head -1 PROJECT.yaml)" "# Contoh lengkap: .kit/templates/PROJECT.example.yaml" "komentar path contoh di PROJECT.yaml diperbarui"
assert_eq "1" "$([ -f docs/KEPUTUSAN.md ] && echo 1)" "KEPUTUSAN.md dibuat bila belum ada"
assert_eq "9.9.9" "$("$YQ" '.toolkit.kit_version' PROJECT.yaml)" "kit_version di-set"
assert_eq "toko" "$("$YQ" '.project.id' PROJECT.yaml)" "PROJECT.yaml tidak ditimpa"
assert_eq "api" "$("$YQ" '.apps[0].id' PROJECT.yaml)" "daftar app tetap"
assert_contains "$OUT" "commands.dev" "WARN commands.dev kosong"
assert_contains "$OUT" "ke staging" "mencetak langkah berikutnya"
assert_contains "$OUT" "Preflight Lean Vibe Kit v9.9.9" "preflight dijalankan dengan versi baru"
assert_eq "" "$(git status --porcelain)" "semua perubahan ter-commit"
assert_exit 2 "branch upgrade sudah ada → ditolak" -- scripts/upgrade-kit.sh "$KIT"

# CLAUDE.md milik project sendiri (bukan versi kit) tidak ditimpa.
git checkout -q main; git branch -qD chore/upgrade-kit-9.9.9
echo "# CLAUDE.md project lama" > CLAUDE.md; git commit -qam "claude sendiri"
assert_exit 0 "upgrade berikutnya tanpa argumen (lokasi diingat)" -- scripts/upgrade-kit.sh
assert_eq "# CLAUDE.md project lama" "$(cat CLAUDE.md)" "CLAUDE.md sendiri tidak ditimpa"
assert_contains "$OUT" "gabungkan CLAUDE.md" "petunjuk menggabungkan CLAUDE.md"
finish
