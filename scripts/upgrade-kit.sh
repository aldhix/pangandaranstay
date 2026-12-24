#!/usr/bin/env bash
# Upgrade Lean Vibe Kit di project ini dengan satu perintah. TIDAK push.
# Pemakaian (dari folder project, di path mana pun):
#   <folder-kit>/scripts/upgrade-kit.sh      → kit = folder tempat skrip ini berada (pertama kali)
#   scripts/upgrade-kit.sh [<folder-kit>]    → kit = argumen, atau lokasi kit yang diingat dari upgrade sebelumnya
# Lokasi kit diingat di .git/config project (git config lean.kitPath), tidak ikut commit.
# Disalin: CLAUDE.md (hanya bila versi kit), scripts/, .githooks/, .claude/hooks/, .claude/agents/ (subagen kit), .claude/skills/ (skill kit), .kit/templates/, docs/kit/ (panduan kit + DESAIN.md + 3D.md + AXUM.md; salinan lama docs/STAGING.md, docs/KIT-GUIDE.md, templates/PROJECT.example.yaml dihapus).
# .claude/settings.json: hanya aturan izin `.env` yang diganti dengan versi kit; aturan lain tidak disentuh.
# .github/workflows/papan.yml (papan fitur). docs/KEPUTUSAN.md hanya bila belum ada. docs/ROADMAP.md lama tidak disentuh:
# dipindah ke papan oleh scripts/board.sh buat (lihat pesan akhir).
# PROJECT.yaml tidak ditimpa (hanya kit_version + komentar path contoh).
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"
require_yq_v4
P="$(kit_root)"; cd "$P"
self="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
if [ -n "${1:-}" ]; then KIT="$1"
elif [ "$self" != "$(pwd -P)" ]; then KIT="$self"
else KIT="$(git config lean.kitPath || true)"; fi
[ -n "$KIT" ] || die "lokasi kit belum diketahui. Jalankan dari folder kit: <folder-kit>/scripts/upgrade-kit.sh (mis. ~/lean-vibe-kit/scripts/upgrade-kit.sh)" 2
[ -f "$KIT/scripts/VERSION" ] || die "folder kit tidak ditemukan: $KIT (ambil dulu: git clone https://github.com/aldhix/lean-vibe-kit.git <folder-kit>)" 2
KIT="$(cd "$KIT" && pwd -P)"
[ "$KIT" != "$(pwd -P)" ] || die "jalankan dari folder project, bukan folder kit." 2
[ -f PROJECT.yaml ] || die "PROJECT.yaml tidak ditemukan. Project belum memakai kit: lihat docs/kit/KIT-GUIDE.md bagian 4 (adopsi) di folder kit." 2
[ -z "$(git status --porcelain)" ] || die "ada perubahan belum di-commit. Simpan atau selesaikan dulu." 2

if git -C "$KIT" remote get-url origin >/dev/null 2>&1; then
  git -C "$KIT" pull -q --ff-only || warn "git pull di folder kit gagal; memakai versi kit yang ada."
fi
ver="$(tr -d '[:space:]' < "$KIT/scripts/VERSION")"
# Versi lama = milik project (bukan kit yang menjalankan skrip ini); project < v1.0.12 belum punya scripts/VERSION.
if [ -f scripts/VERSION ]; then old="$(tr -d '[:space:]' < scripts/VERSION)"; else old="$("$YQ" '.toolkit.kit_version // "?"' PROJECT.yaml)"; fi
stg="$(staging_branch)"; br="chore/upgrade-kit-$ver"
git rev-parse -q --verify "refs/heads/$br" >/dev/null && die "branch '$br' sudah ada. Selesaikan atau hapus dulu." 2
base="$stg"; git rev-parse -q --verify "refs/heads/$stg" >/dev/null || base="origin/$stg"
git rev-parse -q --verify "$base" >/dev/null || die "branch staging '$stg' tidak ditemukan" 2
git checkout -q -b "$br" "$base" || die "tidak bisa membuat branch $br" 1
info "Upgrade kit v$old → v$ver di branch $br"

cp -R "$KIT/scripts/." scripts/
# Skrip lama milik kit yang sudah dihapus dari kit (v1.6.0: ROADMAP diganti papan fitur).
rm -f scripts/lib/roadmap.sh
mkdir -p .githooks .claude/hooks .kit/templates docs/kit
cp -R "$KIT/.githooks/." .githooks/
cp -R "$KIT/.claude/hooks/." .claude/hooks/
# Subagen kit (v1.2.0): hanya file milik kit yang disalin/ditimpa; subagen buatan project (nama lain) tidak disentuh.
if [ -d "$KIT/.claude/agents" ]; then mkdir -p .claude/agents && cp "$KIT"/.claude/agents/*.md .claude/agents/; fi
# Skill kit (v1.5.0): hanya folder skill milik kit yang disalin/ditimpa; skill buatan project tidak disentuh.
if [ -d "$KIT/.claude/skills" ]; then
  for d in "$KIT"/.claude/skills/*/; do n="$(basename "$d")"; mkdir -p ".claude/skills/$n" && cp -R "$d." ".claude/skills/$n/"; done
fi
cp -R "$KIT/.kit/templates/." .kit/templates/
cp "$KIT"/docs/kit/*.md docs/kit/
# Lokasi lama panduan kit (≤ v1.1.2): milik kit, dihapus agar tidak ganda.
rm -f docs/STAGING.md docs/KIT-GUIDE.md
# Lokasi lama contoh PROJECT.yaml (≤ v1.1.2): hanya file kit yang dihapus; folder templates/ dihapus bila jadi kosong.
rm -f templates/PROJECT.example.yaml; rmdir templates 2>/dev/null || true
sed -i.bak 's|^# Contoh lengkap: templates/|# Contoh lengkap: .kit/templates/|' PROJECT.yaml && rm -f PROJECT.yaml.bak
if [ -f .claude/settings.json ]; then
  envs="$("$YQ" -p=json -o=json -I=0 '[.permissions.deny[] | select(test("\.env"))]' "$KIT/.claude/settings.json")"
  export envs
  "$YQ" -i -p=json -o=json -I=2 '.permissions.deny = ([(.permissions.deny // [])[] | select(test("\.env") | not)] + (strenv(envs) | from_json))' \
    .claude/settings.json || warn "aturan .env di .claude/settings.json gagal diperbarui; samakan manual dengan $KIT/.claude/settings.json"
else
  cp "$KIT/.claude/settings.json" .claude/
fi
[ -f docs/KEPUTUSAN.md ] || { cp "$KIT/docs/KEPUTUSAN.md" docs/; info "  + docs/KEPUTUSAN.md dibuat"; }
# Papan fitur (v1.6.0): workflow GitHub Actions milik kit selalu disalin/ditimpa; workflow project lain tidak disentuh.
mkdir -p .github/workflows && cp "$KIT/.github/workflows/papan.yml" .github/workflows/
if [ ! -f CLAUDE.md ] || head -1 CLAUDE.md | grep -q 'Lean Vibe Kit'; then
  cp "$KIT/CLAUDE.md" CLAUDE.md
else
  warn "CLAUDE.md project bukan versi kit, tidak ditimpa. Minta Claude: gabungkan CLAUDE.md dengan $KIT/CLAUDE.md"
fi
git config lean.kitPath "$KIT"
export ver; "$YQ" -i '.toolkit.kit_version = strenv(ver)' PROJECT.yaml

n="$("$YQ" '.apps | length' PROJECT.yaml)"
for ((k = 0; k < ${n:-0}; k++)); do
  [ "$("$YQ" ".apps[$k].status" PROJECT.yaml)" = active ] || continue
  id="$("$YQ" ".apps[$k].id" PROJECT.yaml)"; ty="$("$YQ" ".apps[$k].type" PROJECT.yaml)"
  miss=""
  for c in dev lint build; do
    [ "$c" = dev ] && case "$ty" in api|web|monolith) ;; *) continue ;; esac
    [ -n "$("$YQ" ".apps[$k].commands.$c // \"\"" PROJECT.yaml)" ] || miss="$miss commands.$c"
  done
  [ -z "$miss" ] || warn "app '$id' belum punya:$miss (isi di PROJECT.yaml; dev untuk scripts/dev.sh, lint/build untuk scripts/check.sh)"
done

scripts/install-hooks.sh >/dev/null
echo; scripts/preflight.sh || warn "preflight GAGAL; perbaiki baris FAIL di atas sebelum lanjut."
git add -A
git commit -q -m "chore: upgrade kit ke v$ver" || die "commit gagal (lihat pesan hook)" 1
echo
info "✓ Kit v$ver ter-commit di branch $br (lokal, belum di-push)."
if "$YQ" -e '.board.number' PROJECT.yaml >/dev/null 2>&1; then
  info "Langkah berikutnya: cek perubahan (git show --stat), lalu jalankan claude dan ketik: ke staging"
else
  info "Langkah berikutnya: papan fitur belum ada. Siapkan izin papan (docs/kit/KIT-GUIDE.md, bagian Papan fitur),"
  info "  lalu jalankan claude di branch ini dan ketik: buat papan (ROADMAP lama ikut dipindah), lalu: ke staging"
fi
