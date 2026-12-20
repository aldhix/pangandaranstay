import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router'

export const JUMLAH_LANGKAH = 6

export function Progres({ langkah }: { langkah: number }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">
        Langkah {langkah} dari {JUMLAH_LANGKAH}
      </p>
      <div role="progressbar" aria-label="Kemajuan pendaftaran" aria-valuemin={1} aria-valuemax={JUMLAH_LANGKAH} aria-valuenow={langkah} className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-[width] duration-200 ease-out" style={{ width: `${(langkah / JUMLAH_LANGKAH) * 100}%` }} />
      </div>
    </div>
  )
}

/** Tombol utama kanan bawah, Kembali di kirinya; di HP selebar layar. */
export function KerangkaWizard({ langkah, onKembali, onKirim, aksiAkhir, children }: { langkah: number; onKembali: () => void; onKirim: (e: FormEvent) => void; aksiAkhir: ReactNode; children: ReactNode }) {
  const kelasTombol = 'sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 ease-out'
  return (
    <form onSubmit={onKirim} noValidate className="space-y-6">
      <Progres langkah={langkah} />
      {children}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:justify-between">
        {langkah === 1 ? (
          <Link to="/" className={`${kelasTombol} border hover:bg-surface-2`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Batal
          </Link>
        ) : (
          <button type="button" onClick={onKembali} className={`${kelasTombol} border hover:bg-surface-2`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali
          </button>
        )}
        {langkah < JUMLAH_LANGKAH ? (
          <button type="submit" className={`${kelasTombol} bg-accent text-accent-fg hover:opacity-90 active:opacity-80`}>
            Lanjut
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        ) : (
          aksiAkhir
        )}
      </div>
    </form>
  )
}
