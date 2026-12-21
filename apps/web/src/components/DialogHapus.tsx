import { Loader2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { GalatAksi, GalatSesi } from '../api/admin.ts'
import { Dialog } from './Dialog.tsx'

/** Konfirmasi hapus penginapan. Satu kirim sekaligus; galat tampil di dalam dialog. */
export function DialogHapus({ nama, onHapus, onTutup, onSelesai, onSesiHabis }: { nama: string; onHapus: () => Promise<void>; onTutup: () => void; onSelesai: () => void; onSesiHabis: () => void }) {
  const [kirim, setKirim] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const sedang = useRef(false)

  const hapus = async () => {
    if (sedang.current) return
    sedang.current = true
    setKirim(true)
    setGalat(null)
    try {
      await onHapus()
      onSelesai()
    } catch (e) {
      if (e instanceof GalatSesi) onSesiHabis()
      else setGalat(e instanceof GalatAksi ? e.message : 'Gagal menghapus. Periksa koneksi lalu coba lagi.')
    } finally {
      sedang.current = false
      setKirim(false)
    }
  }
  const dasar = 'sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <Dialog judul="Hapus penginapan?" onTutup={() => !kirim && onTutup()}>
      <p className="text-sm text-muted">
        <strong className="text-fg">{nama}</strong> beserta tipe kamar dan fotonya akan dihapus permanen.
      </p>
      {galat && (
        <p role="alert" className="text-sm text-danger">
          {galat}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onTutup} disabled={kirim} className={`${dasar} border bg-surface hover:bg-surface-2`}>
          Batal
        </button>
        <button type="button" onClick={hapus} disabled={kirim} className={`${dasar} bg-danger text-accent-fg hover:opacity-90 active:opacity-80`}>
          {kirim && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Hapus
        </button>
      </div>
    </Dialog>
  )
}
