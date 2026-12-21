import type { DrafPengajuan, FotoPengajuan, KamarDraf } from '../../types/api.ts'

export type Galat = Record<string, string>

export const normalWa = (s: string) => s.replace(/[\s-]/g, '').replace(/^\+/, '')
export const waValid = (s: string) => /^(0|62)8\d{7,11}$/.test(normalWa(s))
export const mapsValid = (s: string) => {
  try {
    const u = new URL(s.trim())
    // Sama dengan aturan server (StoreSubmissionRequest): hanya https + host Google.
    return u.protocol === 'https:' && /(^|\.)(google\.(com|co\.id|[a-z]{2,3})|goo\.gl)$/.test(u.hostname)
  } catch {
    return false
  }
}
export const angka = (s: string) => (s.trim() === '' ? NaN : Number(s))

export function galatKamar(k: KamarDraf): Galat {
  const g: Galat = {}
  if (k.nama.trim().length < 2) g.nama = 'Nama tipe kamar wajib diisi.'
  const kap = angka(k.kapasitas)
  if (!Number.isInteger(kap) || kap < 1 || kap > 20) g.kapasitas = 'Kapasitas 1 sampai 20 orang.'
  for (const h of ['weekday', 'weekend', 'holiday'] as const) {
    const n = angka(k[h])
    if (!Number.isInteger(n) || n < 10000) g[h] = 'Isi tarif minimal Rp 10.000 (angka saja).'
  }
  return g
}

/** Galat per langkah (1-6). Kunci galat = nama isian; langkah 5 → `kamar.<uid>.<isian>`. */
export function galatLangkah(langkah: number, d: DrafPengajuan, foto: FotoPengajuan): Galat {
  const g: Galat = {}
  if (langkah === 1) {
    if (d.namaPj.trim().length < 2) g.namaPj = 'Nama penanggung jawab wajib diisi.'
    if (!waValid(d.whatsapp)) g.whatsapp = 'Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.'
  } else if (langkah === 2) {
    if (d.nama.trim().length < 3) g.nama = 'Nama penginapan wajib diisi (minimal 3 huruf).'
    if (!d.kategori) g.kategori = 'Pilih kategori.'
    if (!d.kawasan) g.kawasan = 'Pilih kawasan.'
    if (d.deskripsi.trim().length < 20) g.deskripsi = 'Ceritakan penginapan Anda (minimal 20 huruf).'
  } else if (langkah === 3) {
    if (d.alamat.trim().length < 5) g.alamat = 'Alamat wajib diisi.'
    if (!mapsValid(d.mapsUrl)) g.mapsUrl = 'Tempel link Google Maps yang valid.'
  } else if (langkah === 4) {
    if (foto.penginapan.length < 1) g.foto = 'Tambahkan minimal 1 foto penginapan.'
  } else if (langkah === 5) {
    for (const k of d.kamar) for (const [f, v] of Object.entries(galatKamar(k))) g[`kamar.${k.uid}.${f}`] = v
  } else if (langkah === 6) {
    if (!d.setuju) g.setuju = 'Centang persetujuan sebelum mengirim.'
  }
  return g
}

/**
 * Galat form admin (langkah 1-5: info, lokasi & kontak, fasilitas, kamar, periksa).
 * Draft boleh belum lengkap: hanya nama, kategori, kawasan (dan nama tipe kamar) wajib;
 * format WA/Maps/angka dicek bila diisi.
 */
export function galatLangkahAdmin(langkah: number, d: DrafPengajuan): Galat {
  const g: Galat = {}
  if (langkah === 1) {
    if (d.nama.trim().length < 3) g.nama = 'Nama penginapan wajib diisi (minimal 3 huruf).'
    if (!d.kategori) g.kategori = 'Pilih kategori.'
    if (!d.kawasan) g.kawasan = 'Pilih kawasan.'
  } else if (langkah === 2) {
    if (d.whatsapp.trim() !== '' && !waValid(d.whatsapp)) g.whatsapp = 'Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.'
    if (d.mapsUrl.trim() !== '' && !mapsValid(d.mapsUrl)) g.mapsUrl = 'Tempel link Google Maps yang valid.'
  } else if (langkah === 4) {
    for (const k of d.kamar) {
      const p = `kamar.${k.uid}.`
      if (k.nama.trim().length < 2) g[`${p}nama`] = 'Nama tipe kamar wajib diisi.'
      if (k.kapasitas.trim() !== '' && !(Number.isInteger(angka(k.kapasitas)) && angka(k.kapasitas) >= 1 && angka(k.kapasitas) <= 20)) g[`${p}kapasitas`] = 'Kapasitas 1 sampai 20 orang.'
      for (const h of ['weekday', 'weekend', 'holiday'] as const) {
        if (k[h].trim() !== '' && !(Number.isInteger(angka(k[h])) && angka(k[h]) >= 0)) g[`${p}${h}`] = 'Isi tarif dengan angka (tanpa titik atau minus).'
      }
    }
  }
  return g
}
