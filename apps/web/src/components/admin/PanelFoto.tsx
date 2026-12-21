import { ArrowLeft, ArrowRight, Loader2, Plus, Star, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { GalatAksi, GalatSesi, hapusFoto, urutkanFoto, uploadFoto, type TargetFoto } from '../../api/admin.ts'
import type { FotoAdmin, TipeKamarAdmin } from '../../types/api.ts'
import { Dialog } from '../Dialog.tsx'

const MAKS_BYTE = 5 * 1024 * 1024
const FORMAT = ['image/jpeg', 'image/png', 'image/webp']
const tombolIkon = 'sentuh inline-flex size-8 items-center justify-center rounded-md border bg-surface transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50'
const tombolDasar = 'sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50'

type Unggahan = { key: number; nama: string; preview: string; status: 'unggah' | 'gagal'; pesan?: string }

function cekFile(f: File): string | null {
  if (!FORMAT.includes(f.type)) return 'Format harus JPG, PNG, atau WebP.'
  if (f.size > MAKS_BYTE) return 'Ukuran maksimal 5 MB.'
  return null
}

function BagianFoto({ judul, target, awal, onSesiHabis, onBerubah }: { judul: string; target: TargetFoto; awal: FotoAdmin[]; onSesiHabis: () => void; onBerubah?: () => void }) {
  const [foto, setFoto] = useState<FotoAdmin[]>(awal)
  const [unggahan, setUnggahan] = useState<Unggahan[]>([])
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const [hapus, setHapus] = useState<FotoAdmin | null>(null)
  const [galatHapus, setGalatHapus] = useState<string | null>(null)
  const sedang = useRef(false) // cegah klik ganda sebelum tombol sempat nonaktif
  const nomor = useRef(0)
  const preview = useRef(new Set<string>())
  const antrean = useRef<Promise<void>>(Promise.resolve()) // unggah satu per satu: tiap balasan = daftar lengkap terbaru
  const inputId = `tambah-foto-${target.jenis}-${target.jenis === 'kamar' ? target.kamarId : 0}`
  const mengunggah = unggahan.some((u) => u.status === 'unggah')

  useEffect(() => {
    const set = preview.current
    return () => set.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const aksi = async (kerja: () => Promise<FotoAdmin[]>, pesanGagal: string, tulisGalat: (p: string) => void): Promise<boolean> => {
    if (sedang.current) return false
    sedang.current = true
    setSibuk(true)
    setGalat(null)
    setGalatHapus(null)
    try {
      setFoto(await kerja()) // samakan dengan nilai dari server
      onBerubah?.()
      return true
    } catch (e) {
      if (e instanceof GalatSesi) onSesiHabis()
      else tulisGalat(e instanceof GalatAksi && e.status === 422 ? e.message : pesanGagal)
      return false
    } finally {
      sedang.current = false
      setSibuk(false)
    }
  }

  const geser = (i: number, ke: number) => {
    const idUrut = foto.map((f) => f.key)
    ;[idUrut[i], idUrut[ke]] = [idUrut[ke], idUrut[i]]
    void aksi(() => urutkanFoto(target, idUrut), 'Gagal mengubah urutan. Coba lagi.', setGalat)
  }
  const jadikanUtama = (i: number) => {
    const idUrut = [foto[i].key, ...foto.filter((_, j) => j !== i).map((f) => f.key)]
    void aksi(() => urutkanFoto(target, idUrut), 'Gagal mengubah foto utama. Coba lagi.', setGalat)
  }
  const konfirmasiHapus = async () => {
    if (!hapus) return
    const ok = await aksi(() => hapusFoto(target, hapus.key), 'Gagal menghapus. Periksa koneksi lalu coba lagi.', setGalatHapus)
    if (ok) setHapus(null)
  }

  const pilih = (daftar: FileList | null) => {
    if (!daftar) return
    for (const file of Array.from(daftar)) {
      const key = ++nomor.current
      const url = URL.createObjectURL(file)
      preview.current.add(url)
      const salah = cekFile(file)
      if (salah) {
        setUnggahan((u) => [...u, { key, nama: file.name, preview: url, status: 'gagal', pesan: salah }])
        continue
      }
      setUnggahan((u) => [...u, { key, nama: file.name, preview: url, status: 'unggah' }])
      antrean.current = antrean.current.then(() =>
        uploadFoto(target, file)
          .then((daftarBaru) => {
            setFoto(daftarBaru) // samakan dengan nilai dari server
            onBerubah?.()
            setUnggahan((u) => u.filter((x) => x.key !== key))
          })
          .catch((e: unknown) => {
            if (e instanceof GalatSesi) return onSesiHabis()
            const pesan = e instanceof GalatAksi && e.status === 422 ? e.message : 'Gagal mengunggah. Periksa koneksi lalu coba lagi.'
            setUnggahan((u) => u.map((x) => (x.key === key ? { ...x, status: 'gagal', pesan } : x)))
          }),
      )
    }
  }

  return (
    <section aria-label={judul} className="space-y-3 rounded-xl border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{judul}</h3>
        <label htmlFor={inputId} aria-disabled={sibuk} className={`${tombolDasar} cursor-pointer border bg-surface hover:bg-surface-2 ${sibuk ? 'pointer-events-none opacity-50' : ''}`}>
          <Plus className="size-4" aria-hidden="true" /> Tambah foto
        </label>
        <input id={inputId} type="file" disabled={sibuk} multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { pilih(e.target.files); e.target.value = '' }} />
      </div>

      {galat && (
        <p role="alert" className="text-sm text-danger">
          {galat}
        </p>
      )}

      {foto.length === 0 && unggahan.length === 0 ? (
        <p className="text-sm text-muted">Belum ada foto.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {foto.map((f, i) => (
            <li key={f.key} className="space-y-1.5">
              <div className="relative">
                <img src={f.url} alt={`${judul} ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-md border object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-accent px-1.5 py-0.5 text-xs font-medium text-accent-fg">Utama</span>}
              </div>
              <div className="flex items-center gap-1">
                <button type="button" title="Geser ke kiri" aria-label={`Geser foto ${i + 1} ke kiri`} disabled={sibuk || mengunggah || i === 0} onClick={() => geser(i, i - 1)} className={tombolIkon}>
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
                <button type="button" title="Geser ke kanan" aria-label={`Geser foto ${i + 1} ke kanan`} disabled={sibuk || mengunggah || i === foto.length - 1} onClick={() => geser(i, i + 1)} className={tombolIkon}>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
                {i !== 0 && (
                  <button type="button" title="Jadikan utama" aria-label={`Jadikan foto ${i + 1} utama`} disabled={sibuk || mengunggah} onClick={() => jadikanUtama(i)} className={tombolIkon}>
                    <Star className="size-4" aria-hidden="true" />
                  </button>
                )}
                <button type="button" title="Hapus" aria-label={`Hapus foto ${i + 1}`} disabled={sibuk || mengunggah} onClick={() => { setGalatHapus(null); setHapus(f) }} className={`${tombolIkon} ml-auto text-danger`}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
          {unggahan.map((u) => (
            <li key={u.key} className="space-y-1.5" aria-label={`Unggahan ${u.nama}`}>
              <img src={u.preview} alt={`Pratinjau ${u.nama}`} className={`aspect-[4/3] w-full rounded-md border object-cover ${u.status === 'unggah' ? 'opacity-60' : ''}`} />
              {u.status === 'unggah' ? (
                <p role="status" className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Mengunggah…
                </p>
              ) : (
                <div className="flex items-start justify-between gap-1">
                  <p role="alert" className="text-xs text-danger">
                    {u.pesan}
                  </p>
                  <button type="button" title="Tutup" aria-label={`Singkirkan ${u.nama}`} onClick={() => setUnggahan((l) => l.filter((x) => x.key !== u.key))} className={tombolIkon}>
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {hapus && (
        <Dialog judul="Hapus foto?" onTutup={() => !sibuk && setHapus(null)}>
          <p className="text-sm text-muted">Foto ini akan dihapus permanen{foto[0]?.key === hapus.key && foto.length > 1 ? '; foto berikutnya menjadi foto utama' : ''}.</p>
          {galatHapus && (
            <p role="alert" className="text-sm text-danger">
              {galatHapus}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setHapus(null)} disabled={sibuk} className={`${tombolDasar} border bg-surface hover:bg-surface-2`}>
              Batal
            </button>
            <button type="button" onClick={konfirmasiHapus} disabled={sibuk} className={`${tombolDasar} bg-danger text-accent-fg hover:opacity-90 active:opacity-80`}>
              {sibuk && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Hapus
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}

/** Panel Foto halaman Tinjau: foto penginapan + satu bagian per tipe kamar. */
export function PanelFoto({ idPenginapan, fotoPenginapan, kamar, onSesiHabis, onBerubah }: { idPenginapan: number; fotoPenginapan: FotoAdmin[]; kamar: TipeKamarAdmin[]; onSesiHabis: () => void; onBerubah?: () => void }) {
  return (
    <section aria-label="Foto" className="space-y-3">
      <h2 className="text-sm font-semibold">Foto</h2>
      <BagianFoto judul="Foto penginapan" target={{ jenis: 'penginapan', id: idPenginapan }} awal={fotoPenginapan} onSesiHabis={onSesiHabis} onBerubah={onBerubah} />
      {kamar.map((k) => (
        <BagianFoto key={k.id} judul={k.name} target={{ jenis: 'kamar', id: idPenginapan, kamarId: k.id }} awal={k.photos} onSesiHabis={onSesiHabis} onBerubah={onBerubah} />
      ))}
    </section>
  )
}
