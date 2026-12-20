import { Loader2, Search, SearchX, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ambilKatalog, ambilPilihan } from '../api/katalog.ts'
import { KartuPenginapan } from '../components/KartuPenginapan.tsx'
import { PilihTema } from '../components/PilihTema.tsx'
import { SkeletonKartu } from '../components/Skeleton.tsx'
import { useFilterUrl } from '../hooks/useFilterUrl.ts'
import type { MetaHalaman, Penginapan, PilihanKatalog, Urutan } from '../types/api.ts'

type Status = 'memuat' | 'ok' | 'gagal'

// Foto sampul sementara (4a). Sebelum rilis diganti foto pantai Pangandaran asli di public/sampul.jpg.
const fotoSampul = 'https://picsum.photos/id/1050/1600/900'

const urutan: { nilai: Urutan; label: string }[] = [
  { nilai: 'terbaru', label: 'Terbaru' },
  { nilai: 'harga_asc', label: 'Termurah' },
  { nilai: 'harga_desc', label: 'Termahal' },
]

const isian =
  'h-9 rounded-full border bg-surface px-4 text-sm transition-colors duration-150 ease-out hover:bg-surface-2 focus-visible:outline-accent'

function Chip({ aktif, onClick, children }: { aktif: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      onClick={onClick}
      className="sentuh h-9 shrink-0 rounded-full border px-4 text-xs font-medium transition-colors duration-150 ease-out hover:bg-surface-2 bg-surface aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-fg"
    >
      {children}
    </button>
  )
}

export default function Beranda() {
  const [filter, setFilter] = useFilterUrl()
  const [teks, setTeks] = useState(filter.q)
  const [pilihan, setPilihan] = useState<PilihanKatalog>({ categories: [], locations: [] })
  const [items, setItems] = useState<Penginapan[]>([])
  const [meta, setMeta] = useState<MetaHalaman | null>(null)
  const [status, setStatus] = useState<Status>('memuat')
  const [muatLagi, setMuatLagi] = useState(false)
  const [galatLagi, setGalatLagi] = useState(false)
  const [ulang, setUlang] = useState(0)
  const lagiRef = useRef<AbortController | null>(null)

  // Pilihan kategori/kawasan dari "API".
  useEffect(() => {
    const ctrl = new AbortController()
    ambilPilihan(ctrl.signal)
      .then(setPilihan)
      .catch(() => undefined)
    return () => ctrl.abort()
  }, [])

  // Kotak cari mengikuti URL (tombol kembali, reset).
  const [qLama, setQLama] = useState(filter.q)
  if (qLama !== filter.q) {
    setQLama(filter.q)
    setTeks(filter.q)
  }

  // Debounce ketikan cari ±300 ms.
  useEffect(() => {
    if (teks === filter.q) return
    const t = setTimeout(() => setFilter({ q: teks }, true), 300)
    return () => clearTimeout(t)
  }, [teks, filter.q, setFilter])

  // Muat halaman 1 tiap filter berubah; balasan lama dibuang.
  useEffect(() => {
    const ctrl = new AbortController()
    lagiRef.current?.abort()
    setStatus('memuat')
    setMuatLagi(false)
    setGalatLagi(false)
    ambilKatalog(filter, 1, ctrl.signal)
      .then((r) => {
        setItems(r.data)
        setMeta(r.meta)
        setStatus('ok')
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setStatus('gagal')
      })
    return () => ctrl.abort()
  }, [filter, ulang])

  const lagi = useCallback(() => {
    if (!meta || muatLagi) return
    const ctrl = new AbortController()
    lagiRef.current = ctrl
    setMuatLagi(true)
    setGalatLagi(false)
    ambilKatalog(filter, meta.current_page + 1, ctrl.signal)
      .then((r) => {
        setItems((lama) => [...lama, ...r.data])
        setMeta(r.meta)
        setMuatLagi(false)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setGalatLagi(true)
          setMuatLagi(false)
        }
      })
  }, [filter, meta, muatLagi])

  const reset = () => setFilter({ q: '', kategori: '', kawasan: '', urut: 'terbaru' })
  const adaLagi = meta !== null && meta.current_page < meta.last_page

  return (
    <div className="min-h-dvh">
      <header className="relative isolate overflow-hidden">
        <img src={fotoSampul} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-photo-overlay" />
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-3 text-on-photo sm:pb-12">
          <div className="flex h-10 items-center justify-between">
            <span className="flex items-center gap-2 text-base font-semibold">
              <span className="grid size-9 place-items-center rounded-lg bg-surface">
                <img src="/logo.svg" alt="" width="28" height="28" className="size-7" />
              </span>
              <span>PangandaranStay</span>
            </span>
            <PilihTema className="border-transparent bg-surface" />
          </div>
          <p className="mt-8 text-xs font-medium tracking-wide uppercase opacity-90 sm:mt-12">Katalog penginapan Pangandaran</p>
          <h1 className="mt-2 max-w-xl text-2xl font-semibold leading-tight sm:text-3xl">Temukan penginapan terbaik untuk liburanmu.</h1>
          <div className="relative mt-6 sm:max-w-lg">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              placeholder="Cari nama hotel, villa, homestay…"
              aria-label="Cari nama penginapan"
              className="h-11 w-full rounded-full border-0 bg-surface pl-10 pr-4 text-sm text-fg shadow-lg placeholder:text-muted focus-visible:outline-accent"
            />
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-10 border-b bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
          <div className="-mx-4 flex flex-1 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Kategori">
            <Chip aktif={filter.kategori === ''} onClick={() => setFilter({ kategori: '' })}>
              Semua
            </Chip>
            {pilihan.categories.map((k) => (
              <Chip key={k.id} aktif={filter.kategori === String(k.id)} onClick={() => setFilter({ kategori: String(k.id) })}>
                {k.name}
              </Chip>
            ))}
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Kawasan"
              value={filter.kawasan}
              onChange={(e) => setFilter({ kawasan: e.target.value })}
              className={`${isian} min-w-0 flex-1 sm:w-48 sm:flex-none`}
            >
              <option value="">Semua kawasan</option>
              {pilihan.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Urutkan"
              value={filter.urut}
              onChange={(e) => setFilter({ urut: e.target.value as Urutan })}
              className={`${isian} min-w-0 flex-1 sm:w-36 sm:flex-none`}
            >
              {urutan.map((u) => (
                <option key={u.nilai} value={u.nilai}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-4">
        <p className="h-4 text-xs text-muted" role="status">
          {status === 'ok' && meta ? `${meta.total} penginapan` : ''}
        </p>

        {status === 'memuat' && (
          <div className="mt-3 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Memuat daftar">
            {Array.from({ length: 8 }, (_, i) => (
              <SkeletonKartu key={i} />
            ))}
          </div>
        )}

        {status === 'gagal' && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center" role="alert">
            <TriangleAlert className="size-6 text-danger" />
            <p>Penginapan gagal dimuat. Periksa koneksi, lalu coba lagi.</p>
            <button type="button" onClick={() => setUlang((n) => n + 1)} className="sentuh h-9 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90">
              Coba lagi
            </button>
          </div>
        )}

        {status === 'ok' && items.length === 0 && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center">
            <SearchX className="size-6 text-muted" />
            <p>Penginapan tidak ditemukan</p>
            <button type="button" onClick={reset} className="sentuh h-9 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90">
              Reset filter
            </button>
          </div>
        )}

        {status === 'ok' && items.length > 0 && (
          <>
            <ul className="mt-3 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => (
                <li key={p.id}>
                  <KartuPenginapan item={p} />
                </li>
              ))}
            </ul>
            {galatLagi && (
              <p className="mt-4 text-center text-danger" role="alert">
                Gagal memuat lebih banyak. Coba lagi.
              </p>
            )}
            {adaLagi && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={lagi}
                  disabled={muatLagi}
                  className="sentuh inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {muatLagi && <Loader2 className="size-4 animate-spin" />}
                  Muat lebih banyak
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
