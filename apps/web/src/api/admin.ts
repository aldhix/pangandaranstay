// API admin F07 (Kontrak: docs/plans/2026-12-21-F07-login-dashboard.md). Token Bearer Sanctum, 7 hari.
import { config } from '../config.ts'
import type { DrafPengajuan, KamarDraf, ParamPenginapanAdmin, PenginapanAdminDetail, PenginapanUbah, ResponDaftarAdmin } from '../types/api.ts'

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
  errors?: Record<string, string[]>
  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.errors = errors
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
    const body = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> }
    throw new GalatAksi(res.status, body.message ?? `HTTP ${res.status}`, body.errors)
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

// F11: kelola penginapan (Kontrak API: docs/plans/2026-12-21-F11-kelola-penginapan.md).

/** 422 dengan galat per isian; kunci sudah dipetakan ke kunci galat form (mis. `mapsUrl`, `kamar.<uid>.weekday`). */
export class GalatForm extends GalatAksi {
  galat: Record<string, string>
  constructor(message: string, galat: Record<string, string>) {
    super(422, message)
    this.galat = galat
  }
}

const angka = (n: number | null | undefined) => (n == null ? '' : String(n))
const dariDetail = (d: PenginapanAdminDetail): PenginapanUbah => ({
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
    kamar: d.room_types.map((k) => ({ uid: `k-${k.id}`, id: k.id, nama: k.name, kapasitas: angka(k.capacity), weekday: angka(k.prices.weekday), weekend: angka(k.prices.weekend), holiday: angka(k.prices.holiday), fasilitas: k.facilities.map((f) => f.key) })),
    setuju: false,
  },
})
export const ambilPenginapanUbah = async (id: number, signal?: AbortSignal): Promise<PenginapanUbah> => dariDetail(await ambilPenginapanAdminDetail(id, signal))

const kosongNull = (s: string): string | null => (s.trim() === '' ? null : s.trim())
const angkaNull = (s: string): number | null => (s.trim() === '' ? null : Number(s))

/** Isi form → body kontrak. */
export const susunBodyPenginapan = (d: DrafPengajuan) => ({
  name: d.nama.trim(),
  category_id: Number(d.kategori),
  location_id: Number(d.kawasan),
  description: kosongNull(d.deskripsi),
  address: kosongNull(d.alamat),
  maps_url: kosongNull(d.mapsUrl),
  contact_name: kosongNull(d.namaPj),
  whatsapp_number: kosongNull(d.whatsapp),
  facilities: d.fasilitas,
  room_types: d.kamar.map((k) => ({
    id: k.id ?? null,
    name: k.nama.trim(),
    capacity: angkaNull(k.kapasitas),
    price_weekday: angkaNull(k.weekday),
    price_weekend: angkaNull(k.weekend),
    price_holiday: angkaNull(k.holiday),
    facilities: k.fasilitas,
  })),
})

const KUNCI_FORM: Record<string, string> = {
  name: 'nama',
  category_id: 'kategori',
  location_id: 'kawasan',
  description: 'deskripsi',
  address: 'alamat',
  maps_url: 'mapsUrl',
  contact_name: 'namaPj',
  whatsapp_number: 'whatsapp',
}
const KUNCI_KAMAR: Record<string, string> = { name: 'nama', capacity: 'kapasitas', price_weekday: 'weekday', price_weekend: 'weekend', price_holiday: 'holiday', id: 'nama' }

/** Kunci galat API → kunci galat form. Kunci tak dikenal (mis. `missing`, fasilitas: chip tanpa pesan galat) cukup tampil dekat Simpan. */
export function petakanGalat(errors: Record<string, string[]>, kamar: KamarDraf[]): Record<string, string> {
  const hasil: Record<string, string> = {}
  for (const [kunci, pesan] of Object.entries(errors)) {
    const tujuan = pesan[0]
    if (!tujuan) continue
    const m = /^room_types\.(\d+)(?:\.([a-z_]+))?/.exec(kunci)
    if (m) {
      const k = kamar[Number(m[1])]
      const isian = m[2] ? KUNCI_KAMAR[m[2]] : 'nama'
      if (k && isian) hasil[`kamar.${k.uid}.${isian}`] ??= tujuan
    } else if (KUNCI_FORM[kunci]) {
      hasil[KUNCI_FORM[kunci]] ??= tujuan
    }
  }
  return hasil
}

export async function simpanPenginapan(id: number | null, data: DrafPengajuan): Promise<{ id: number }> {
  try {
    const hasil = await ambilDetail(id === null ? '/accommodations' : `/accommodations/${id}`, { method: id === null ? 'POST' : 'PUT', body: susunBodyPenginapan(data) })
    return { id: hasil.id }
  } catch (e) {
    if (e instanceof GalatAksi && e.status === 422 && e.errors) {
      const galat = petakanGalat(e.errors, data.kamar)
      if (Object.keys(galat).length > 0) throw new GalatForm(e.message, galat)
    }
    throw e
  }
}

export const hapusPenginapan = async (id: number): Promise<void> => {
  await panggil<void>(`/accommodations/${id}`, { method: 'DELETE' })
}

// ---- F12 (4a): DATA TIRUAN SEMENTARA foto penginapan/kamar. Diganti panggilan API sungguhan di 4c. ----
export type FotoAdmin = { id: number; url: string }
export type TargetFoto = { jenis: 'penginapan' } | { jenis: 'kamar'; id: number }

const tunda = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
let idFotoTiruan = 1000

/** MOCK: unggah satu foto. Nama file memuat "gagal" → meniru 422 (isi file bukan gambar). */
export async function uploadFoto(_target: TargetFoto, file: File): Promise<FotoAdmin> {
  await tunda(600)
  if (/gagal/i.test(file.name)) throw new GalatAksi(422, 'Isi file bukan gambar yang valid.')
  return { id: ++idFotoTiruan, url: URL.createObjectURL(file) }
}

/** MOCK: simpan urutan baru (daftar id). Mengembalikan daftar menurut urutan itu. */
export async function urutkanFoto(_target: TargetFoto, daftar: FotoAdmin[], idUrut: number[]): Promise<FotoAdmin[]> {
  await tunda(300)
  return idUrut.map((id) => daftar.find((f) => f.id === id)).filter((f): f is FotoAdmin => f !== undefined)
}

/** MOCK: hapus foto. Penginapan terbit tidak boleh kehilangan foto terakhirnya (meniru 422). */
export async function hapusFoto(target: TargetFoto, daftar: FotoAdmin[], id: number, statusTerbit: boolean): Promise<FotoAdmin[]> {
  await tunda(300)
  if (target.jenis === 'penginapan' && statusTerbit && daftar.length === 1) {
    throw new GalatAksi(422, 'Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.')
  }
  return daftar.filter((f) => f.id !== id)
}
