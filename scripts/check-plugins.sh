#!/usr/bin/env bash
# Cek plugin Claude Code: Superpowers dan Frontend Design (keduanya wajib, lihat CLAUDE.md "Skill wajib"). Tanpa kuota Claude.
# Membaca ~/.claude/plugins/installed_plugins.json, ~/.claude/plugins/synced/, dan enabledPlugins
# di settings (user + project). Exit 1 bila salah satu tidak tersedia.
# Env: KIT_CLAUDE_HOME (default ~/.claude), dipakai test.
set -uo pipefail
CH="${KIT_CLAUDE_HOME:-$HOME/.claude}"
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
installed="$CH/plugins/installed_plugins.json"

# ID plugin terpasang, mis. superpowers@claude-plugins-official
ids() { [ -f "$installed" ] && grep -oE "\"$1@[^\"]+\"" "$installed" | tr -d '"' | sort -u; }

# Bernilai 0 bila id dinonaktifkan (false) di settings user/project/local.
disabled() {
  local f v state=""
  for f in "$CH/settings.json" "$ROOT/.claude/settings.json" "$ROOT/.claude/settings.local.json"; do
    [ -f "$f" ] || continue
    v="$(grep -oE "\"$1\"[[:space:]]*:[[:space:]]*(true|false)" "$f" | grep -oE '(true|false)$' | tail -1)"
    [ -n "$v" ] && state="$v"
  done
  [ "$state" = "false" ]
}

status=0
check() { # <nama> <wajib|opsional>
  local name="$1" need="$2" found="" id
  while IFS= read -r id; do
    [ -z "$id" ] && continue
    if disabled "$id"; then echo "  ✗ $name: terpasang tetapi nonaktif ($id). Aktifkan: /plugin → Installed → $name → Enable"; [ "$need" = wajib ] && status=1; return; fi
    found="$id"
  done < <(ids "$name")
  [ -z "$found" ] && [ -d "$CH/plugins/synced/$name" ] && found="$name@synced"
  if [ -n "$found" ]; then echo "  ✓ $name ($found)"; return; fi
  echo "  ✗ $name belum terpasang. Pasang: jalankan claude, lalu ketik /plugin install $name@claude-plugins-official"
  [ "$need" = wajib ] && status=1
}

echo "— Plugin Claude Code"
check superpowers wajib
check frontend-design wajib
[ "$status" -eq 0 ] || echo "  Kedua plugin wajib. Setelah dipasang, jalankan ulang skrip ini."
exit $status
