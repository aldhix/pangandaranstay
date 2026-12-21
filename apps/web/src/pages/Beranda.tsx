import { Loader2, Search, SearchX, SlidersHorizontal, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ambilKatalog, ambilOpsiFilter, hitungKatalog } from '../api/katalog.ts'
import { KartuPenginapan } from '../components/KartuPenginapan.tsx'
import { PanelFilter, hitungFilterAktif } from '../components/PanelFilter.tsx'
import { TombolDaftar } from '../components/TombolDaftar.tsx'
import { Pilih } from '../components/Pilih.tsx'
import { FooterPublik } from '../components/FooterPublik.tsx'
import { PilihTema } from '../components/PilihTema.tsx'
import { SkeletonKartu } from '../components/Skeleton.tsx'
import { saringDenganOpsi, useFilterUrl } from '../hooks/useFilterUrl.ts'
import type { MetaHalaman, OpsiFilter, Penginapan, PilihanKatalog, Urutan } from '../types/api.ts'

type Status = 'memuat' | 'ok' | 'gagal'


const urutan: { nilai: Urutan; label: string }[] = [
  { nilai: 'terbaru', label: 'Terbaru' },
  { nilai: 'harga_asc', label: 'Termurah' },
  { nilai: 'harga_desc', label: 'Termahal' },
]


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
  const [opsi, setOpsi] = useState<OpsiFilter | null>(null)
  const [opsiSelesai, setOpsiSelesai] = useState(false)
  const [panelBuka, setPanelBuka] = useState(false)
  const tutupPanel = useCallback(() => setPanelBuka(false), [])
  const lagiRef = useRef<AbortController | null>(null)

  // Satu request /catalog/options: kategori, kawasan, fasilitas, rentang harga, jenis hari.
  const [opsiGagal, setOpsiGagal] = useState(false)
  const [opsiCoba, setOpsiCoba] = useState(0)
  useEffect(() => {
    const ctrl = new AbortController()
    setOpsiGagal(false)
    ambilOpsiFilter(ctrl.signal)
      .then((o) => {
        setPilihan({ categories: o.categories, locations: o.locations })
        setOpsi({ facilities: o.facilities, price_ranges: o.price_ranges, day_types: o.day_types })
        setOpsiSelesai(true)
      })
      .catch(() => {
        if (ctrl.signal.aborted) return
        setOpsiGagal(true)
        setOpsiSelesai(true)
      })
    return () => ctrl.abort()
  }, [opsiCoba])

  // Nilai URL yang tak dikenal opsi API diabaikan (tunggu opsi bila URL memuat filter F02).
  const efektif = useMemo(() => saringDenganOpsi(filter, opsi), [filter, opsi])
  const tungguOpsi = !opsiSelesai && (filter.hari !== '' || filter.harga !== '' || filter.fasilitas.length > 0)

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
    if (tungguOpsi) return
    const ctrl = new AbortController()
    lagiRef.current?.abort()
    setStatus('memuat')
    setMuatLagi(false)
    setGalatLagi(false)
    ambilKatalog(efektif, 1, ctrl.signal)
      .then((r) => {
        setItems(r.data)
        setMeta(r.meta)
        setStatus('ok')
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setStatus('gagal')
      })
    return () => ctrl.abort()
  }, [efektif, ulang, tungguOpsi])

  const lagi = useCallback(() => {
    if (!meta || muatLagi) return
    const ctrl = new AbortController()
    lagiRef.current = ctrl
    setMuatLagi(true)
    setGalatLagi(false)
    ambilKatalog(efektif, meta.current_page + 1, ctrl.signal)
      .then((r) => {
        setItems((lama) => {
          const ada = new Set(lama.map((p) => p.id))
          return [...lama, ...r.data.filter((p) => !ada.has(p.id))]
        })
        setMeta(r.meta)
        setMuatLagi(false)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setGalatLagi(true)
          setMuatLagi(false)
        }
      })
  }, [efektif, meta, muatLagi])

  const reset = () => setFilter({ q: '', kategori: '', kawasan: '', urut: 'terbaru', hari: '', harga: '', tamu: '', fasilitas: [] })
  const jumlahAktif = hitungFilterAktif(efektif)
  const adaLagi = meta !== null && meta.current_page < meta.last_page

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 md:h-16 md:py-0 md:grid-cols-[1fr_minmax(0,28rem)_1fr]">
          <span className="flex items-center gap-2 text-base font-semibold">
            <img src="/logo.svg" alt="" width="32" height="32" className="size-8" />
            <span>
              Pangandaran<span className="text-accent">Stay</span>
            </span>
          </span>
          <div className="relative col-span-2 row-start-2 md:col-span-1 md:col-start-2 md:row-start-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              placeholder="Cari nama hotel, villa, homestay…"
              aria-label="Cari nama penginapan"
              maxLength={100}
              className="h-10 w-full rounded-full border bg-surface-2 pl-10 pr-4 text-sm transition-colors duration-150 ease-out placeholder:text-muted hover:border-accent focus:bg-surface focus-visible:outline-accent"
            />
          </div>
          <div className="flex items-center justify-self-end gap-2">
            <TombolDaftar />
            <PilihTema />
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-10 border-b bg-surface/90 backdrop-blur">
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
            <button
              type="button"
              onClick={() => setPanelBuka(true)}
              aria-haspopup="dialog"
              aria-label={jumlahAktif > 0 ? `Filter (${jumlahAktif})` : 'Filter'}
              className="sentuh inline-flex h-9 shrink-0 items-center gap-2 rounded-full border bg-surface px-4 text-sm transition-colors duration-150 ease-out hover:border-accent"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span aria-hidden="true">Filter</span>
              {jumlahAktif > 0 && (
                <span aria-hidden="true" className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-medium text-accent-fg">
                  {jumlahAktif}
                </span>
              )}
            </button>
            <Pilih label="Kawasan" value={filter.kawasan} onChange={(v) => setFilter({ kawasan: v })} className="min-w-0 flex-1 sm:w-48 sm:flex-none">
              <option value="">Semua kawasan</option>
              {pilihan.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Pilih>
            <Pilih label="Urutkan" value={filter.urut} onChange={(v) => setFilter({ urut: v as Urutan })} className="min-w-0 flex-1 sm:w-36 sm:flex-none">
              {urutan.map((u) => (
                <option key={u.nilai} value={u.nilai}>
                  {u.label}
                </option>
              ))}
            </Pilih>
          </div>
        </div>
      </div>

      <PanelFilter
        buka={panelBuka}
        onTutup={tutupPanel}
        opsi={opsi}
        opsiGagal={opsiGagal}
        onCobaLagi={() => setOpsiCoba((n) => n + 1)}
        filter={efektif}
        onTerapkan={(d) => setFilter(d)}
        hitung={hitungKatalog}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Temukan penginapan terbaik untuk liburanmu.</h1>
          <p className="mt-1 h-4 text-xs text-muted" role="status">
            {status === 'ok' && meta ? `${meta.total} penginapan` : ''}
          </p>
        </div>

        {status === 'memuat' && (
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Memuat daftar">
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
            <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
      <FooterPublik />
    </div>
  )
}
