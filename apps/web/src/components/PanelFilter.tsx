import { Loader2, Minus, Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { DrafFilter, FilterKatalog, OpsiFilter } from '../types/api.ts'

const KOSONG: DrafFilter = { hari: '', harga: '', tamu: '', fasilitas: [] }
const TAMU_MAKS = 20

const kunci = (d: DrafFilter) => JSON.stringify([d.hari, d.harga, d.tamu, [...d.fasilitas].sort()])

export function hitungFilterAktif(f: DrafFilter): number {
  return (f.hari ? 1 : 0) + (f.harga ? 1 : 0) + (f.tamu ? 1 : 0) + f.fasilitas.length
}

function Chip({ aktif, onClick, children }: { aktif: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      onClick={onClick}
      className="sentuh h-9 rounded-full border bg-surface px-4 text-xs font-medium transition-colors duration-150 ease-out hover:bg-surface-2 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-fg"
    >
      {children}
    </button>
  )
}

function Bagian({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{judul}</legend>
      {children}
    </fieldset>
  )
}

type Props = {
  buka: boolean
  onTutup: () => void
  opsi: OpsiFilter | null
  /** `/catalog/options` gagal: tampilkan pesan + "Coba lagi". */
  opsiGagal?: boolean
  onCobaLagi?: () => void
  /** Filter yang sedang berlaku (dari URL). */
  filter: FilterKatalog
  onTerapkan: (draf: DrafFilter) => void
  /** Jumlah hasil untuk draf; `signal` dibatalkan bila draf berubah lagi. */
  hitung: (draf: FilterKatalog, signal: AbortSignal) => Promise<number>
}

export function PanelFilter({ buka, onTutup, opsi, opsiGagal = false, onCobaLagi, filter, onTerapkan, hitung }: Props) {
  const idJudul = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const tutupRef = useRef<HTMLButtonElement>(null)
  const [draf, setDraf] = useState<DrafFilter>(KOSONG)
  const [tampil, setTampil] = useState(false)
  const [jumlah, setJumlah] = useState<number | null>(null)
  const [galat, setGalat] = useState(false)

  // Draf mengikuti filter berlaku bila filter berubah dari luar (tombol kembali, reset). Draf tak hilang saat panel ditutup.
  const berlaku: DrafFilter = { hari: filter.hari, harga: filter.harga, tamu: filter.tamu, fasilitas: filter.fasilitas }
  const [kunciLama, setKunciLama] = useState<string | null>(null)
  if (kunciLama !== kunci(berlaku)) {
    setKunciLama(kunci(berlaku))
    setDraf(berlaku)
  }

  // Hitung jumlah hasil draf; balasan lama dibuang.
  const kunciDraf = kunci(draf)
  useEffect(() => {
    if (!buka) return
    const ctrl = new AbortController()
    setJumlah(null)
    setGalat(false)
    hitung({ ...filter, ...draf }, ctrl.signal)
      .then(setJumlah)
      .catch(() => {
        if (!ctrl.signal.aborted) setGalat(true)
      })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buka, kunciDraf, filter.q, filter.kategori, filter.kawasan, filter.urut, hitung])

  // Fokus, Esc, jebakan Tab, kunci scroll, animasi masuk, kembalikan fokus.
  useEffect(() => {
    if (!buka) {
      setTampil(false)
      return
    }
    const sebelum = document.activeElement as HTMLElement | null
    const raf = requestAnimationFrame(() => setTampil(true))
    tutupRef.current?.focus()
    const overflowLama = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const tombol = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onTutup()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const fokusable = panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])')
      if (fokusable.length === 0) return
      const awal = fokusable[0]
      const akhir = fokusable[fokusable.length - 1]
      const aktif = document.activeElement
      if (!panelRef.current.contains(aktif)) {
        e.preventDefault()
        awal.focus()
      } else if (e.shiftKey && aktif === awal) {
        e.preventDefault()
        akhir.focus()
      } else if (!e.shiftKey && aktif === akhir) {
        e.preventDefault()
        awal.focus()
      }
    }
    document.addEventListener('keydown', tombol)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', tombol)
      document.body.style.overflow = overflowLama
      sebelum?.focus()
    }
  }, [buka, onTutup])

  if (!buka) return null

  const ubahFas = (key: string) =>
    setDraf((d) => ({ ...d, fasilitas: d.fasilitas.includes(key) ? d.fasilitas.filter((k) => k !== key) : [...d.fasilitas, key] }))
  const tamuNum = Number(draf.tamu) || 0
  const setTamu = (n: number) => setDraf((d) => ({ ...d, tamu: n < 1 ? '' : String(Math.min(n, TAMU_MAKS)) }))

  return (
    <div className="fixed inset-0 z-30">
      <div className="absolute inset-0 bg-fg/40" onClick={onTutup} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idJudul}
        className={`absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-2xl border bg-surface shadow-lg transition-transform duration-200 ease-out motion-reduce:transition-none md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[26rem] md:rounded-l-2xl md:rounded-tr-none ${
          tampil ? 'translate-x-0 translate-y-0' : 'translate-y-full md:translate-x-full md:translate-y-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <h2 id={idJudul} className="text-base font-semibold">
            Filter
          </h2>
          <button ref={tutupRef} type="button" onClick={onTutup} aria-label="Tutup filter" title="Tutup" className="sentuh grid size-9 place-items-center rounded-full transition-colors duration-150 ease-out hover:bg-surface-2">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-4">
          {!opsi && opsiGagal ? (
            <div role="alert" className="flex flex-col items-start gap-3 py-6 text-sm">
              <p>Opsi filter gagal dimuat.</p>
              <button type="button" onClick={onCobaLagi} className="sentuh h-10 rounded-md border px-4 font-medium transition-colors duration-150 ease-out hover:bg-surface-2">Coba lagi</button>
            </div>
          ) : !opsi ? (
            <div className="space-y-4" aria-busy="true" aria-label="Memuat opsi filter">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-surface-2" />
              ))}
            </div>
          ) : (
            <>
              <Bagian judul="Jenis hari">
                <div role="radiogroup" aria-label="Jenis hari" className="grid grid-flow-col auto-cols-fr rounded-full border bg-surface-2 p-0.5">
                  {[{ key: '', label: 'Semua' }, ...opsi.day_types].map((h) => (
                    <label key={h.key} className="relative">
                      <input
                        type="radio"
                        name="jenis-hari"
                        value={h.key}
                        checked={draf.hari === h.key}
                        onChange={() => setDraf((d) => ({ ...d, hari: h.key }))}
                        className="peer sr-only"
                      />
                      <span className="sentuh grid h-8 cursor-pointer place-items-center rounded-full px-2 text-xs font-medium transition-colors duration-150 ease-out peer-checked:bg-accent peer-checked:text-accent-fg peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                        {h.label}
                      </span>
                    </label>
                  ))}
                </div>
              </Bagian>

              <Bagian judul="Harga per malam">
                <div className="flex flex-wrap gap-2">
                  {opsi.price_ranges.map((r) => (
                    <Chip key={r.key} aktif={draf.harga === r.key} onClick={() => setDraf((d) => ({ ...d, harga: d.harga === r.key ? '' : r.key }))}>
                      {r.label}
                    </Chip>
                  ))}
                </div>
              </Bagian>

              <Bagian judul="Tamu">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setTamu(tamuNum - 1)} disabled={tamuNum === 0} aria-label="Kurangi tamu" title="Kurangi" className="sentuh grid size-9 place-items-center rounded-full border transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40">
                    <Minus className="size-4" aria-hidden="true" />
                  </button>
                  <output aria-label="Jumlah tamu" className="min-w-16 text-center text-sm font-medium tabular-nums">
                    {draf.tamu || 'Semua'}
                  </output>
                  <button type="button" onClick={() => setTamu(tamuNum + 1)} disabled={tamuNum >= TAMU_MAKS} aria-label="Tambah tamu" title="Tambah" className="sentuh grid size-9 place-items-center rounded-full border transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40">
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </Bagian>

              <Bagian judul="Fasilitas penginapan">
                <div className="flex flex-wrap gap-2">
                  {opsi.facilities.accommodation.map((f) => (
                    <Chip key={f.key} aktif={draf.fasilitas.includes(f.key)} onClick={() => ubahFas(f.key)}>
                      {f.label}
                    </Chip>
                  ))}
                </div>
              </Bagian>

              <Bagian judul="Fasilitas kamar">
                <div className="flex flex-wrap gap-2">
                  {opsi.facilities.room.map((f) => (
                    <Chip key={f.key} aktif={draf.fasilitas.includes(f.key)} onClick={() => ubahFas(f.key)}>
                      {f.label}
                    </Chip>
                  ))}
                </div>
              </Bagian>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 border-t bg-surface px-5 py-3">
          <button type="button" onClick={() => setDraf(KOSONG)} disabled={hitungFilterAktif(draf) === 0} className="sentuh h-10 rounded-md border px-4 text-sm font-medium transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40">
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onTerapkan(draf)
              onTutup()
            }}
            disabled={!opsi}
            className="sentuh inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {jumlah === null && !galat && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {galat ? 'Tampilkan penginapan' : jumlah === null ? 'Tampilkan' : `Tampilkan ${jumlah} penginapan`}
          </button>
        </div>
      </div>
    </div>
  )
}
