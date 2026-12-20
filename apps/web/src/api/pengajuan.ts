import type { DrafPengajuan, FotoPengajuan, HasilPengajuan } from '../types/api.ts'

/** Galat validasi server (422): pesan per isian. */
export class GalatValidasi extends Error {
  errors: Record<string, string[]>
  constructor(errors: Record<string, string[]>, message = 'Data belum valid') {
    super(message)
    this.errors = errors
  }
}

// DATA TIRUAN (4a): di 4c diganti POST /api/submissions (multipart) sesuai Kontrak API.
type Simulasi = { galat: null | '422' | '500'; tunda: number }
const simulasi: Simulasi = { galat: null, tunda: 800 }

/** Untuk test/pratinjau: atur hasil tiruan berikutnya. */
export function aturSimulasiPengajuan(s: Partial<Simulasi>) {
  Object.assign(simulasi, s)
}

export function kirimPengajuan(_data: DrafPengajuan, _foto: FotoPengajuan, signal?: AbortSignal): Promise<HasilPengajuan> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      if (simulasi.galat === '422') reject(new GalatValidasi({ whatsapp: ['Nomor WhatsApp tidak valid.'] }))
      else if (simulasi.galat === '500') reject(new Error('HTTP 500'))
      else resolve({ id: 1 })
    }, simulasi.tunda)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Dibatalkan', 'AbortError'))
    })
  })
}
