import { config } from '../config.ts'
import { perkecilFoto } from '../components/wizard/perkecil.ts'
import type { DrafPengajuan, FotoPengajuan, FotoPilihan, HasilPengajuan } from '../types/api.ts'

/** Galat validasi server (422): pesan per isian. */
export class GalatValidasi extends Error {
  errors: Record<string, string[]>
  constructor(errors: Record<string, string[]>, message = 'Data belum valid') {
    super(message)
    this.errors = errors
  }
}

/** Galat server selain 422 (mis. 429 terlalu banyak percobaan); `message` dari server bila ada. */
export class GalatServer extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Susun body multipart sesuai Kontrak API POST /api/submissions. */
export function susunFormPengajuan(data: DrafPengajuan, foto: FotoPengajuan, turnstileToken: string): FormData {
  const f = new FormData()
  f.append('contact_name', data.namaPj.trim())
  f.append('whatsapp_number', data.whatsapp.trim())
  f.append('name', data.nama.trim())
  f.append('category_id', data.kategori)
  f.append('location_id', data.kawasan)
  f.append('description', data.deskripsi.trim())
  f.append('address', data.alamat.trim())
  f.append('maps_url', data.mapsUrl.trim())
  data.fasilitas.forEach((k) => f.append('facilities[]', k))
  foto.penginapan.forEach((x) => f.append('images[]', x.file))
  data.kamar.forEach((k, i) => {
    f.append(`room_types[${i}][name]`, k.nama.trim())
    f.append(`room_types[${i}][capacity]`, k.kapasitas)
    f.append(`room_types[${i}][price_weekday]`, k.weekday)
    f.append(`room_types[${i}][price_weekend]`, k.weekend)
    f.append(`room_types[${i}][price_holiday]`, k.holiday)
    k.fasilitas.forEach((x) => f.append(`room_types[${i}][facilities][]`, x))
    ;(foto.kamar[k.uid] ?? []).forEach((x) => f.append(`room_types[${i}][images][]`, x.file))
  })
  f.append('consent', data.setuju ? '1' : '0')
  f.append('turnstile_token', turnstileToken)
  return f
}

type ResponGalat = { message?: string; errors?: Record<string, string[]> }

/** Semua foto diperkecil + EXIF dibuang sebelum dikirim. */
async function perkecilSemua(foto: FotoPengajuan): Promise<FotoPengajuan> {
  const kecil = (daftar: FotoPilihan[]) => Promise.all(daftar.map(async (x) => ({ ...x, file: await perkecilFoto(x.file) })))
  const kamar = await Promise.all(Object.entries(foto.kamar).map(async ([uid, d]) => [uid, await kecil(d)] as const))
  return { penginapan: await kecil(foto.penginapan), kamar: Object.fromEntries(kamar) }
}

export async function kirimPengajuan(data: DrafPengajuan, foto: FotoPengajuan, turnstileToken: string, signal?: AbortSignal): Promise<HasilPengajuan> {
  const fotoKecil = await perkecilSemua(foto)
  const res = await fetch(`${config.apiBase}/submissions`, {
    method: 'POST',
    body: susunFormPengajuan(data, fotoKecil, turnstileToken),
    headers: { Accept: 'application/json' },
    signal,
  })
  if (res.status === 201 || res.ok) return ((await res.json()) as { data: HasilPengajuan }).data
  const body = (await res.json().catch(() => ({}))) as ResponGalat
  if (res.status === 422) throw new GalatValidasi(body.errors ?? {}, body.message)
  throw new GalatServer(res.status, body.message ?? `HTTP ${res.status}`)
}
