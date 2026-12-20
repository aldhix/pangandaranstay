// Satu-satunya tempat membaca env di web. Kosong = lokal (proxy Vite /api → :8000).
const apiUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export const config = {
  apiBase: `${apiUrl}/api`,
}
