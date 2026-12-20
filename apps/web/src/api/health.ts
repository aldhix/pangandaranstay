import { config } from '../config.ts'
import type { Health } from '../types/api.ts'

export async function cekHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch(`${config.apiBase}/health`, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as Health
}
