#!/usr/bin/env bash
# PreToolUse guard untuk tool Bash Claude Code (Lean Vibe Kit).
# Memblokir: git push (bentuk apa pun), perintah deploy yang dikenal, --no-verify,
# perubahan core.hooksPath, dan git commit/merge saat berada di branch ter-deploy (staging = main, production; dari PROJECT.yaml). Exit 2 = blokir; pesan di stderr dibaca Claude.
# Bukan batas keamanan mutlak: tujuannya mencegah kelalaian AI. Owner tetap bebas push/deploy sendiri.
set -f
input="$(cat)"
if [ "${KIT_GUARD_NO_JQ:-}" != "1" ] && command -v jq >/dev/null 2>&1; then
  cmd="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null)"
else
  cmd="$(printf '%s' "$input" | "${KIT_YQ:-yq}" -p json -o y '.tool_input.command // ""' 2>/dev/null)"
fi
[ -z "$cmd" ] && exit 0

block() {
  {
    echo "DIBLOKIR oleh guard Lean Vibe Kit: $1"
    echo "Aturan project: AI tidak pernah menjalankan git push, deploy, --no-verify, atau mengubah Git hooks."
    echo "Yang harus dilakukan: tulis langkahnya untuk owner (lihat docs/DEPLOYMENT.md); owner yang menjalankan."
  } >&2
  exit 2
}

# Branch saat ini dan branch ter-deploy (KIT_GUARD_BRANCH hanya untuk test).
proj="${CLAUDE_PROJECT_DIR:-.}"
cur_branch() {
  if [ -n "${KIT_GUARD_BRANCH:-}" ]; then echo "$KIT_GUARD_BRANCH"; return; fi
  git -C "$proj" symbolic-ref --quiet --short HEAD 2>/dev/null
}
protected_branches() {
  local m="" s="" y="${KIT_YQ:-yq}"
  if [ -f "$proj/PROJECT.yaml" ] && command -v "$y" >/dev/null 2>&1; then
    m="$("$y" '.project.default_branch // ""' "$proj/PROJECT.yaml" 2>/dev/null)"
    s="$("$y" '.project.staging_branch // ""' "$proj/PROJECT.yaml" 2>/dev/null)"
  fi
  case "$m" in ""|null) m=production ;; esac
  case "$s" in ""|null) s=main ;; esac
  echo "$m $s"
}

# Normalisasi: hilangkan kutip, backtick, kurung; ubah pemisah perintah menjadi baris baru.
norm="$(printf '%s' "$cmd" | tr '\r\n' ';;' | sed -E "s/[\"'\`()]/ /g; s/\\\$/ /g; s/(\&\&|\|\||;|\||&)/\n/g")"

while IFS= read -r seg; do
  read -r -a t <<< "$seg"
  # Lewati prefix pembungkus dan assignment variabel.
  i=0
  while [ $i -lt ${#t[@]} ]; do
    w="${t[$i]}"
    case "$w" in
      *=*) case "$w" in -*) break ;; esac; i=$((i+1)) ;;
      sudo|env|nohup|nice|time|command|builtin|exec|xargs|noglob|stdbuf) i=$((i+1)) ;;
      timeout) i=$((i+2)) ;;
      bash|sh|zsh|dash) i=$((i+1)); [ "${t[$i]:-}" = "-c" ] && i=$((i+1)); [ "${t[$i]:-}" = "-lc" ] && i=$((i+1)) ;;
      -c|-lc) i=$((i+1)) ;;
      npx|bunx|pnpx) i=$((i+1)); while [[ "${t[$i]:-}" == -* ]]; do i=$((i+1)); done ;;
      pnpm|yarn) if [ "${t[$((i+1))]:-}" = "dlx" ]; then i=$((i+2)); else break; fi ;;
      *) break ;;
    esac
  done
  [ $i -ge ${#t[@]} ] && continue
  prog="${t[$i]##*/}"; prog="${prog##*\\}"; prog="${prog%.exe}"; prog="${prog%.EXE}"
  rest=("${t[@]:$((i+1))}")
  # Token tanpa opsi (untuk mencocokkan subcommand deploy).
  plain=(); for w in "${rest[@]}"; do [[ "$w" == -* ]] || plain+=("$w"); done
  p2="${plain[*]:0:2}"; p1="${plain[0]:-}"

  case "$prog" in
    git)
      j=0; sub=""
      while [ $j -lt ${#rest[@]} ]; do
        w="${rest[$j]}"
        case "$w" in
          -C|-c|--git-dir|--work-tree|--namespace|--exec-path|--super-prefix|--config-env) j=$((j+2)) ;;
          -*) j=$((j+1)) ;;
          *) sub="$w"; break ;;
        esac
      done
      args=("${rest[@]:$((j+1))}")
      case "$sub" in
        push) block "git push" ;;
        commit|merge)
          b="$(cur_branch)"
          for pb in $(protected_branches); do
            [ -n "$b" ] && [ "$b" = "$pb" ] && {
              echo "DIBLOKIR oleh guard Lean Vibe Kit: git $sub di branch '$b' (branch ini ter-deploy otomatis)." >&2
              echo "Yang harus dilakukan: buat branch kerja (git checkout -b feat/<nama>) lalu commit di sana. Promosi ke staging/production lewat scripts/promote.sh." >&2
              exit 2; }
          done ;;
        config)
          for w in "${args[@]}"; do
            if [ "$(printf '%s' "$w" | tr 'A-Z' 'a-z')" = "core.hookspath" ] && [ ${#args[@]} -gt 1 ]; then
              block "mengubah core.hooksPath"
            fi
          done ;;
      esac
      for w in "${args[@]}"; do
        [ "$w" = "--no-verify" ] && block "git $sub --no-verify"
        if [ "$sub" = "commit" ] && [[ "$w" =~ ^-[a-zA-Z]*n[a-zA-Z]*$ ]]; then block "git commit -n (--no-verify)"; fi
      done
      ;;
    gcloud)
      for k in "run deploy" "app deploy" "builds submit" "functions deploy" "run services replace"; do
        case " ${plain[*]} " in *" $k "*) block "gcloud $k" ;; esac
      done ;;
    wrangler)
      case "$p1" in deploy|publish) block "wrangler $p1" ;; esac
      case "$p2" in "pages deploy"|"pages publish") block "wrangler $p2" ;; esac ;;
    firebase|vercel|netlify|flyctl|fly|railway|heroku)
      case "$p1" in deploy) block "$prog deploy" ;; esac
      [ "$prog" = "vercel" ] && for w in "${rest[@]}"; do [ "$w" = "--prod" ] && block "vercel --prod"; done ;;
    npm|pnpm|yarn|bun)
      if [ "$p1" = "run" ] || [ "$p1" = "run-script" ]; then s="${plain[1]:-}"; else s="$p1"; fi
      case "$s" in deploy|deploy:*|release|release:*) block "$prog run $s (skrip deploy/release)" ;; esac ;;
  esac
done <<< "$norm"
exit 0
