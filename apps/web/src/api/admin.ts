// API admin F07 (Kontrak: docs/plans/2026-12-21-F07-login-dashboard.md). Token Bearer Sanctum, 7 hari.
import { config } from '../config.ts'
import { GalatMock, mockAmbilUbah, mockHapus, mockSimpan } from '../mocks/penginapanForm.ts'
import type { DrafPengajuan, ParamPenginapanAdmin, PenginapanAdminDetail, PenginapanUbah, ResponDaftarAdmin } from '../types/api.ts'

export type StatusPenginapan = 'pending' | 'published' | 'draft' | 'rejected'
export type JumlahStatus = { status: StatusPenginapan; label: string; total: number }
export type PengajuanRingkas = { id: number; name: string; location: string; submitted_at: string }
export type DashboardAdmin = { counts: JumlahStatus[]; recent: PengajuanRingkas[] }

/** Login ditolak (422/429): pesan dari API untuk ditampilkan. */
export class GalatLogin extends Error {}
/** Token tidak berlaku lagi (401): token sudah dihapus, arahkan ke login. */
export class GalatSesi extends Error {}

const KUNCI_TOKEN = 'admin_token'
const KUNCI_KEDALUWARSA = 'admin_token_expires_at'

export const bacaToken = (): string | null => localStorage.getItem(KUNCI_TOKEN)

export function hapusToken(): void {
  localStorage.removeItem(KUNCI_TOKEN)
  localStorage.removeItem(KUNCI_KEDALUWARSA)
}

/** Ada token dan belum kedaluwarsa. Token kedaluwarsa langsung dihapus. */
export function sudahLogin(): boolean {
  if (!bacaToken()) return false
  const habis = Date.parse(localStorage.getItem(KUNCI_KEDALUWARSA) ?? '')
  if (Number.isNaN(habis) || habis <= Date.now()) {
    hapusToken()
    return false
  }
  return true
}

const kepala = (): HeadersInit => ({ Accept: 'application/json', Authorization: `Bearer ${bacaToken() ?? ''}` })

export async function login(email: string, password: string): Promise<void> {
  const res = await fetch(`${config.apiBase}/admin/login`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (res.status === 422 || res.status === 429) {
    const body = (await res.json().catch(() => ({}))) as { message?: string }
    throw new GalatLogin(body.message ?? 'Email atau password salah.')
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { token, expires_at } = (await res.json()) as { token: string; expires_at: string }
  localStorage.setItem(KUNCI_TOKEN, token)
  localStorage.setItem(KUNCI_KEDALUWARSA, expires_at)
}

/** Cabut token di server; token lokal selalu dihapus. Gagal jaringan diabaikan (token server habis sendiri dalam 7 hari). */
export async function logout(): Promise<void> {
  try {
    await fetch(`${config.apiBase}/admin/logout`, { method: 'POST', headers: kepala() })
  } catch {
    // abaikan
  } finally {
    hapusToken()
  }
}

export async function ambilDashboard(signal?: AbortSignal): Promise<DashboardAdmin> {
  const res = await fetch(`${config.apiBase}/admin/dashboard`, { signal, headers: kepala() })
  if (res.status === 401) {
    hapusToken()
    throw new GalatSesi('Sesi berakhir.')
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return ((await res.json()) as { data: DashboardAdmin }).data
}

// F08: daftar + tinjau penginapan (Kontrak API: docs/plans/2026-12-21-F08-tinjau-pengajuan.md).

/** Aksi ditolak server (404/409/422/500): pesan dari API untuk ditampilkan. */
export class GalatAksi extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function panggil<T>(path: string, init: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const res = await fetch(`${config.apiBase}/admin${path}`, {
    method: init.method ?? 'GET',
    signal: init.signal,
    headers: init.body === undefined ? kepala() : { ...kepala(), 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  if (res.status === 401) {
    hapusToken()
    throw new GalatSesi('Sesi berakhir.')
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string }
    throw new GalatAksi(res.status, body.message ?? `HTTP ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

/** Parameter query sesuai kontrak; nilai kosong tidak dikirim. */
function queryDaftar(p: ParamPenginapanAdmin): string {
  const q = new URLSearchParams()
  q.set('status', p.status)
  const cari = p.search.trim()
  if (cari) q.set('search', cari)
  if (p.category) q.set('category', p.category)
  if (p.location) q.set('location', p.location)
  q.set('page', String(p.page))
  return q.toString()
}

export const ambilPenginapanAdmin = (params: ParamPenginapanAdmin, signal?: AbortSignal): Promise<ResponDaftarAdmin> =>
  panggil<ResponDaftarAdmin>(`/accommodations?${queryDaftar(params)}`, { signal })

const ambilDetail = async (path: string, init?: Parameters<typeof panggil>[1]) => (await panggil<{ data: PenginapanAdminDetail }>(path, init)).data

export const ambilPenginapanAdminDetail = (id: number, signal?: AbortSignal): Promise<PenginapanAdminDetail> => ambilDetail(`/accommodations/${id}`, { signal })
export const publikasikan = (id: number): Promise<PenginapanAdminDetail> => ambilDetail(`/accommodations/${id}/publish`, { method: 'POST' })
export const tolak = (id: number, alasan: string): Promise<PenginapanAdminDetail> =>
  ambilDetail(`/accommodations/${id}/reject`, { method: 'POST', body: { reason: alasan.trim() || null } })
export const keDraft = (id: number): Promise<PenginapanAdminDetail> => ambilDetail(`/accommodations/${id}/draft`, { method: 'POST' })

// F11 (4a): kelola penginapan. MOCK SEMENTARA F11 4a: memakai data tiruan; 4c mengganti isinya dengan API sesuai Kontrak.
const keGalatAksi = (e: unknown): never => {
  if (e instanceof GalatMock) throw new GalatAksi(e.status, e.message)
  throw e
}

const angka = (n: number | null | undefined) => (n == null ? '' : String(n))
/** Detail admin sungguhan (F08) → isi form, agar tombol "Ubah" di tinjau bisa dicoba di 4a. */
const dariDetail = async (id: number): Promise<PenginapanUbah> => {
  const d = await ambilPenginapanAdminDetail(id)
  return {
    id: d.id,
    status: d.status,
    data: {
      namaPj: d.contact_name ?? '',
      whatsapp: d.whatsapp_number ?? '',
      nama: d.name,
      kategori: String(d.category?.id ?? ''),
      kawasan: String(d.location?.id ?? ''),
      deskripsi: d.description ?? '',
      alamat: d.address ?? '',
      mapsUrl: d.maps_url ?? '',
      fasilitas: d.facilities.map((f) => f.key),
      kamar: d.room_types.map((k) => ({ uid: `k-${k.id}`, nama: k.name, kapasitas: angka(k.capacity), weekday: angka(k.prices.weekday), weekend: angka(k.prices.weekend), holiday: angka(k.prices.holiday), fasilitas: k.facilities.map((f) => f.key) })),
      setuju: false,
    },
  }
}
export const ambilPenginapanUbah = (id: number): Promise<PenginapanUbah> => mockAmbilUbah(id, dariDetail).catch(keGalatAksi)
export const simpanPenginapan = (id: number | null, data: DrafPengajuan): Promise<{ id: number }> => mockSimpan(id, data).catch(keGalatAksi)
export const hapusPenginapan = (id: number): Promise<void> => mockHapus(id).catch(keGalatAksi)
