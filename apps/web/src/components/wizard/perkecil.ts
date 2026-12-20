/** Sisi terpanjang foto setelah diperkecil (keputusan owner F05). */
export const SISI_MAKS = 1600
const KUALITAS = 0.8

/**
 * Perkecil foto di browser lalu simpan ulang sebagai JPEG.
 * Menyimpan ulang lewat canvas sekaligus membuang data EXIF (termasuk lokasi GPS).
 * Browser tanpa dukungan atau foto gagal dibaca → file asli dikirim apa adanya (server tetap memvalidasi).
 */
export async function perkecilFoto(file: File): Promise<File> {
  if (typeof createImageBitmap !== 'function') return file
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const skala = Math.min(1, SISI_MAKS / Math.max(bmp.width, bmp.height))
    const w = Math.round(bmp.width * skala)
    const h = Math.round(bmp.height * skala)
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')
    if (!ctx) return file
    ctx.fillStyle = '#fff' // latar putih untuk PNG transparan (JPEG tanpa transparansi)
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', KUALITAS))
    if (!blob) return file
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' })
  } catch {
    return file
  }
}
