// Satu-satunya tempat membaca env di web. Kosong = lokal (proxy Vite /api → :8000).
const apiUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export const config = {
  apiBase: `${apiUrl}/api`,
  // Site key Cloudflare Turnstile (publik). Kosong = widget tidak tampil dan Kirim ditolak dengan pesan.
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '') as string,
}
