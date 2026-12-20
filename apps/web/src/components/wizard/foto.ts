import type { FotoPilihan, KamarDraf } from '../../types/api.ts'

export const TIPE_FOTO = ['image/jpeg', 'image/png', 'image/webp']
export const MAKS_BYTE = 5 * 1024 * 1024
export const MAKS_FOTO_PENGINAPAN = 8
export const MAKS_FOTO_KAMAR = 3
export const MAKS_KAMAR = 5

let urut = 0
export const uidBaru = (awal: string) => `${awal}${++urut}-${Date.now().toString(36)}`

/** Pisahkan berkas valid dan pesan galat (JPG/PNG/WebP, <= 5 MB, sisa tempat). */
export function saring(berkas: File[], sudah: number, maks: number): { baru: FotoPilihan[]; galat: string | null } {
  const baru: FotoPilihan[] = []
  let galat: string | null = null
  for (const f of berkas) {
    if (!TIPE_FOTO.includes(f.type)) galat = `"${f.name}" ditolak: hanya foto JPG, PNG, atau WebP.`
    else if (f.size > MAKS_BYTE) galat = `"${f.name}" ditolak: ukuran foto maksimal 5 MB.`
    else if (sudah + baru.length >= maks) galat = `Maksimal ${maks} foto.`
    else baru.push({ uid: uidBaru('f'), file: f, url: URL.createObjectURL(f) })
  }
  return { baru, galat }
}

export const lepasFoto = (f: FotoPilihan[]) => f.forEach((x) => URL.revokeObjectURL(x.url))

export const kamarBaru = (): KamarDraf => ({ uid: uidBaru('k'), nama: '', kapasitas: '', weekday: '', weekend: '', holiday: '', fasilitas: [] })
