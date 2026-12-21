import { ArrowLeft, MapPin, SearchX, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ambilDetail, ambilLabelHari, GalatHttp } from '../api/detail.ts'
import { formatRupiah, formatTanggal } from '../components/format.ts'
import { Galeri } from '../components/Galeri.tsx'
import { KartuKamar } from '../components/KartuKamar.tsx'
import { DaftarFasilitas } from '../components/LabelFasilitas.tsx'
import { FooterPublik } from '../components/FooterPublik.tsx'
import { PilihTema } from '../components/PilihTema.tsx'
import { Skeleton } from '../components/Skeleton.tsx'
import { TombolDaftar } from '../components/TombolDaftar.tsx'
import { adaKontak, TombolKontak } from '../components/TombolKontak.tsx'
import { metaDetail } from '../seo.ts'
import type { DetailPenginapan, OpsiItem } from '../types/api.ts'

type Status = 'memuat' | 'ok' | 'tidak-ada' | 'gagal'

function Kepala() {
  return (
    <header className="bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 text-base font-semibold">
          <img src="/logo.svg" alt="" width="32" height="32" className="size-8" />
          <span>
            Pangandaran<span className="text-accent">Stay</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <TombolDaftar />
          <PilihTema />
        </div>
      </div>
    </header>
  )
}

function SkeletonDetail() {
  return (
    <div aria-busy="true" aria-label="Memuat detail" data-testid="skeleton-detail" className="space-y-6">
      <Skeleton className="aspect-[4/3] w-full rounded-xl sm:aspect-[16/9]" />
      <div className="space-y-2">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  )
}

export default function Detail() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const lokasi = useLocation()
  const [status, setStatus] = useState<Status>('memuat')
  const [data, setData] = useState<DetailPenginapan | null>(null)
  const [labelHari, setLabelHari] = useState<OpsiItem[]>([])
  const [ulang, setUlang] = useState(0)

  // Muat ulang tiap slug berganti; balasan slug lama dibatalkan.
  useEffect(() => {
    const ctrl = new AbortController()
    setStatus('memuat')
    setData(null)
    Promise.all([ambilDetail(slug, ctrl.signal), ambilLabelHari(ctrl.signal)])
      .then(([d, hari]) => {
        setData(d)
        setLabelHari(hari)
        setStatus('ok')
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return
        setStatus(e instanceof GalatHttp && e.status === 404 ? 'tidak-ada' : 'gagal')
      })
    return () => ctrl.abort()
  }, [slug, ulang])

  // Judul tab + meta description (crawler tanpa JS dilayani Pages Function); dikembalikan saat ditutup.
  useEffect(() => {
    if (!data) return
    const meta = metaDetail(data, window.location.origin)
    const tag = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const semula = { title: document.title, description: tag?.content }
    document.title = meta.title
    if (tag) tag.content = meta.description
    return () => {
      document.title = semula.title
      if (tag && semula.description !== undefined) tag.content = semula.description
    }
  }, [data])

  const hariParam = params.get('hari') ?? ''
  const hari = labelHari.some((h) => h.key === hariParam) ? hariParam : ''

  // Datang dari katalog → history back (filter sama); selain itu ke beranda.
  const dariKatalog = (lokasi.state as { dariKatalog?: boolean } | null)?.dariKatalog === true
  const kontak = data ? adaKontak(data.whatsapp_number, data.maps_url) : false
  const kembali = () => (dariKatalog ? navigate(-1) : navigate('/'))

  const tombolKembali = (
    <button
      type="button"
      onClick={kembali}
      className="sentuh inline-flex h-9 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 ease-out hover:bg-surface-2"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Kembali ke katalog
    </button>
  )

  return (
    <div className="flex min-h-dvh flex-col pb-20 lg:pb-0">
      <Kepala />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-3">
        {status !== 'tidak-ada' && <div className="mb-3 -ml-2">{tombolKembali}</div>}

        {status === 'memuat' && <SkeletonDetail />}

        {status === 'tidak-ada' && (
          <div className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center shadow-sm">
            <SearchX className="size-6 text-muted" aria-hidden="true" />
            <h1 className="text-base font-semibold">Penginapan tidak ditemukan</h1>
            <button type="button" onClick={kembali} className="sentuh h-9 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90">
              Kembali ke katalog
            </button>
          </div>
        )}

        {status === 'gagal' && (
          <div className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center shadow-sm" role="alert">
            <TriangleAlert className="size-6 text-danger" aria-hidden="true" />
            <p>Detail penginapan gagal dimuat. Periksa koneksi, lalu coba lagi.</p>
            <button type="button" onClick={() => setUlang((n) => n + 1)} className="sentuh h-9 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90">
              Coba lagi
            </button>
          </div>
        )}

        {status === 'ok' && data && (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
            <div className="min-w-0 space-y-6">
              <Galeri images={data.images} nama={data.name} />

              <section className="space-y-2">
                <span className="inline-block rounded-full border bg-surface-2 px-2.5 py-1 text-xs font-medium">{data.category.name}</span>
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{data.name}</h1>
                <p className="flex items-start gap-1.5 text-muted">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {data.address ? `${data.location.name} · ${data.address}` : data.location.name}
                  </span>
                </p>
              </section>

              {data.description && (
                <section className="space-y-2">
                  <h2 className="text-base font-semibold">Tentang penginapan</h2>
                  <p className="whitespace-pre-line leading-relaxed">{data.description}</p>
                </section>
              )}

              {data.facilities.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-base font-semibold">Fasilitas</h2>
                  <DaftarFasilitas items={data.facilities} label="Fasilitas penginapan" />
                </section>
              )}

              <section className="space-y-3">
                <h2 className="text-base font-semibold">Tipe kamar</h2>
                {data.room_types.length > 0 ? (
                  <ul className="space-y-3">
                    {data.room_types.map((k) => (
                      <li key={k.id}>
                        <KartuKamar kamar={k} hari={hari} labelHari={labelHari} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted">Tipe kamar belum tersedia. Hubungi pengelola untuk info tarif.</p>
                )}
                <p className="text-xs text-muted">Tarif bersifat informatif, konfirmasi langsung ke pengelola; ketersediaan kamar tidak dijamin.</p>
              </section>

              <p className="text-xs text-muted">Diperbarui {formatTanggal(data.updated_at)}</p>
            </div>

            {(data.room_types.length > 0 || kontak) && (
              <aside className="hidden lg:block">
                <div className="sticky top-6 space-y-3 rounded-xl border bg-surface p-4 shadow-sm">
                  {data.room_types.length > 0 && (
                    <p>
                      <span className="text-xs text-muted">Harga mulai </span>
                      <span className="text-lg font-semibold tabular-nums">{formatRupiah(data.price_from)}</span>
                      <span className="text-xs text-muted"> /malam</span>
                    </p>
                  )}
                  <TombolKontak nama={data.name} nomor={data.whatsapp_number} mapsUrl={data.maps_url} />
                </div>
              </aside>
            )}

            {kontak && (
              <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
                <TombolKontak nama={data.name} nomor={data.whatsapp_number} mapsUrl={data.maps_url} className="mx-auto max-w-6xl" />
              </div>
            )}
          </div>
        )}
      </main>
      <FooterPublik />
    </div>
  )
}
