// API admin F07. Langkah 4a: masih memakai data tiruan (src/mocks/admin.ts); 4c disambung ke API.
import { MOCK_EMAIL, MOCK_PASSWORD, mockDashboard } from '../mocks/admin.ts'

export type StatusPenginapan = 'pending' | 'published' | 'draft' | 'rejected'
export type JumlahStatus = { status: StatusPenginapan; label: string; total: number }
export type PengajuanRingkas = { id: number; name: string; location: string; submitted_at: string }
export type DashboardAdmin = { counts: JumlahStatus[]; recent: PengajuanRingkas[] }

export class GalatLogin extends Error {}

const KUNCI_TOKEN = 'admin_token'

export const bacaToken = (): string | null => localStorage.getItem(KUNCI_TOKEN)
export const sudahLogin = (): boolean => bacaToken() !== null
const hapusToken = () => localStorage.removeItem(KUNCI_TOKEN)

const jeda = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Dibatalkan', 'AbortError'))
    })
  })

/** Login admin. Salah → GalatLogin dengan pesan untuk ditampilkan. */
export async function login(email: string, password: string): Promise<void> {
  await jeda(600)
  if (email.trim().toLowerCase() !== MOCK_EMAIL || password !== MOCK_PASSWORD) {
    throw new GalatLogin('Email atau password salah.')
  }
  localStorage.setItem(KUNCI_TOKEN, 'token-tiruan')
}

export async function logout(): Promise<void> {
  await jeda(200)
  hapusToken()
}

export async function ambilDashboard(signal?: AbortSignal): Promise<DashboardAdmin> {
  await jeda(700, signal)
  return mockDashboard
}
