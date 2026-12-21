// API admin F07 (Kontrak: docs/plans/2026-12-21-F07-login-dashboard.md). Token Bearer Sanctum, 7 hari.
import { config } from '../config.ts'
import { daftarMock, detailMock, GalatMock, keDraftMock, publikasikanMock, tolakMock } from '../mocks/penginapanAdmin.ts'
import type { ParamPenginapanAdmin, PenginapanAdminDetail, ResponDaftarAdmin } from '../types/api.ts'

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

// F08 (4a): sementara data tiruan; 4c mengganti isi fungsi ini dengan fetch ke API (Kontrak API di plan F08).

/** Aksi ditolak server (404/409/422): pesan dari API untuk ditampilkan. */
export class GalatAksi extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function bungkus<T>(p: Promise<T>): Promise<T> {
  try {
    return await p
  } catch (e) {
    if (e instanceof GalatMock) throw new GalatAksi(e.status, e.message)
    throw e
  }
}

export const ambilPenginapanAdmin = (params: ParamPenginapanAdmin, _signal?: AbortSignal): Promise<ResponDaftarAdmin> => bungkus(daftarMock(params))
export const ambilPenginapanAdminDetail = (id: number, _signal?: AbortSignal): Promise<PenginapanAdminDetail> => bungkus(detailMock(id))
export const publikasikan = (id: number): Promise<PenginapanAdminDetail> => bungkus(publikasikanMock(id))
export const tolak = (id: number, alasan: string): Promise<PenginapanAdminDetail> => bungkus(tolakMock(id, alasan))
export const keDraft = (id: number): Promise<PenginapanAdminDetail> => bungkus(keDraftMock(id))
