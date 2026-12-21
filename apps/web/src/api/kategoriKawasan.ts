// API admin F10 kategori & kawasan (Kontrak: docs/plans/2026-12-21-F10-kategori-kawasan.md).
import { panggil } from './admin.ts'

export type JenisAcuan = 'categories' | 'locations'
export type Acuan = { id: number; name: string; accommodations_count: number }

export async function ambilAcuan(jenis: JenisAcuan, search: string, signal?: AbortSignal): Promise<Acuan[]> {
  const cari = search.trim()
  const q = cari ? `?${new URLSearchParams({ search: cari })}` : ''
  return (await panggil<{ data: Acuan[] }>(`/${jenis}${q}`, { signal })).data
}

export async function simpanAcuan(jenis: JenisAcuan, name: string, id?: number): Promise<Acuan> {
  const path = id === undefined ? `/${jenis}` : `/${jenis}/${id}`
  return (await panggil<{ data: Acuan }>(path, { method: id === undefined ? 'POST' : 'PUT', body: { name } })).data
}

export async function hapusAcuan(jenis: JenisAcuan, id: number): Promise<void> {
  await panggil<void>(`/${jenis}/${id}`, { method: 'DELETE' })
}
