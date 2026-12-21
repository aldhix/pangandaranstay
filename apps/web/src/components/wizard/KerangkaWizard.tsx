import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router'

export const JUMLAH_LANGKAH = 6

export function Progres({ langkah, jumlah = JUMLAH_LANGKAH }: { langkah: number; jumlah?: number }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">
        Langkah {langkah} dari {jumlah}
      </p>
      <div role="progressbar" aria-label="Kemajuan pendaftaran" aria-valuemin={1} aria-valuemax={jumlah} aria-valuenow={langkah} className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-[width] duration-200 ease-out" style={{ width: `${(langkah / jumlah) * 100}%` }} />
      </div>
    </div>
  )
}

type PropsKerangka = {
  langkah: number
  onKembali: () => void
  onKirim: (e: FormEvent) => void
  aksiAkhir: ReactNode
  children: ReactNode
  /** Jumlah langkah (bawaan 6). */
  jumlah?: number
  /** Tujuan tombol Batal di langkah 1 (bawaan "/"). */
  batalKe?: string
  /** Bila diisi, nama langkah tampil sebagai tombol yang bisa diklik (mode ubah). */
  namaLangkah?: string[]
  onPilih?: (langkah: number) => void
}

/** Tombol utama kanan bawah, Kembali di kirinya; di HP selebar layar. */
export function KerangkaWizard({ langkah, onKembali, onKirim, aksiAkhir, children, jumlah = JUMLAH_LANGKAH, batalKe = '/', namaLangkah, onPilih }: PropsKerangka) {
  const kelasTombol = 'sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 ease-out'
  return (
    <form onSubmit={onKirim} noValidate className="space-y-6">
      <Progres langkah={langkah} jumlah={jumlah} />
      {namaLangkah && onPilih && (
        <nav aria-label="Langkah formulir" className="flex gap-1 overflow-x-auto">
          {namaLangkah.map((n, i) => (
            <button
              key={n}
              type="button"
              aria-current={i + 1 === langkah ? 'step' : undefined}
              onClick={() => onPilih(i + 1)}
              className={`sentuh h-8 shrink-0 rounded-full border px-3 text-sm transition-colors duration-150 ease-out ${i + 1 === langkah ? 'border-accent bg-accent text-accent-fg' : 'bg-surface hover:border-accent'}`}
            >
              {i + 1}. {n}
            </button>
          ))}
        </nav>
      )}
      {children}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:justify-between">
        {langkah === 1 ? (
          <Link to={batalKe} className={`${kelasTombol} border hover:bg-surface-2`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Batal
          </Link>
        ) : (
          <button type="button" onClick={onKembali} className={`${kelasTombol} border hover:bg-surface-2`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali
          </button>
        )}
        {langkah < jumlah ? (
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
