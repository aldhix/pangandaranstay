import { ArrowLeft, Ban, CircleCheck, FileEdit, Loader2, MapPin, MessageCircle, Pencil, RotateCw, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ambilPenginapanAdminDetail, GalatAksi, GalatSesi, hapusPenginapan, keDraft, publikasikan, tolak } from '../../api/admin.ts'
import { ambilOpsiFilter } from '../../api/katalog.ts'
import { PanelFoto } from '../../components/admin/PanelFoto.tsx'
import { Dialog } from '../../components/Dialog.tsx'
import { DialogHapus } from '../../components/DialogHapus.tsx'
import { formatTanggal } from '../../components/format.ts'
import { KartuKamar } from '../../components/KartuKamar.tsx'
import { DaftarFasilitas } from '../../components/LabelFasilitas.tsx'
import { LabelStatus } from '../../components/LabelStatus.tsx'
import { ItemMenu, MenuAksi } from '../../components/MenuAksi.tsx'
import { Skeleton } from '../../components/Skeleton.tsx'
import { mapsAman } from '../../components/TombolKontak.tsx'
import { AreaIsian } from '../../components/wizard/Isian.tsx'
import type { OpsiItem, PenginapanAdminDetail } from '../../types/api.ts'

const MAKS_ALASAN = 500
const tombolDasar = 'sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50'
const tombolUtama = `${tombolDasar} bg-accent text-accent-fg hover:opacity-90 active:opacity-80`
const tombolBiasa = `${tombolDasar} border bg-surface hover:bg-surface-2`
const tombolBahaya = `${tombolDasar} bg-danger text-accent-fg hover:opacity-90 active:opacity-80`

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border bg-surface p-4">
      <h2 className="text-sm font-semibold">{judul}</h2>
      {children}
    </section>
  )
}

function SkeletonTinjau() {
  return (
    <div data-testid="skeleton-tinjau" className="space-y-6">
      <Skeleton className="h-7 w-1/2" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3 rounded-xl border bg-surface p-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  )
}

function Spinner() {
  return <Loader2 className="size-4 animate-spin" aria-hidden="true" />
}

type JenisDialog = 'tolak' | 'draft' | 'hapus' | null

export default function Tinjau() {
  const { id } = useParams()
  const nomor = Number(id)
  const navigate = useNavigate()
  const [data, setData] = useState<PenginapanAdminDetail | null>(null)
  const [labelHari, setLabelHari] = useState<OpsiItem[]>([])
  const [hilang, setHilang] = useState(false)
  const [gagal, setGagal] = useState(false)
  const [ulang, setUlang] = useState(0)
  const [dialog, setDialog] = useState<JenisDialog>(null)
  const [alasan, setAlasan] = useState('') // tetap tersimpan walau dialog ditutup
  const [kirim, setKirim] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const urut = useRef(0)
  const urutSegar = useRef(0) // balasan segarkan yang lama diabaikan
  const sedang = useRef(false) // cegah klik ganda sebelum tombol sempat nonaktif

  useEffect(() => {
    let batal = false
    Promise.all([ambilPenginapanAdminDetail(nomor), ambilOpsiFilter()])
      .then(([d, opsi]) => {
        if (batal) return
        setData(d)
        setLabelHari(opsi.day_types)
      })
      .catch((e: unknown) => {
        if (batal) return
        if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
        else if (e instanceof GalatAksi && e.status === 404) setHilang(true)
        else setGagal(true)
      })
    return () => {
      batal = true
    }
  }, [nomor, ulang, navigate])

  // Setelah aksi foto: muat ulang detail agar "Belum lengkap", tombol Publikasikan, dan kartu kamar ikut berubah.
  const segarkan = () => {
    const saya = ++urutSegar.current
    ambilPenginapanAdminDetail(nomor)
      .then((d) => {
        if (saya === urutSegar.current) setData(d)
      })
      .catch((e: unknown) => {
        if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
      })
  }

  const jalankan = async (aksi: () => Promise<PenginapanAdminDetail>) => {
    if (sedang.current) return
    sedang.current = true
    urutSegar.current++ // segarkan yang masih berjalan tidak boleh menimpa hasil aksi ini
    const saya = ++urut.current
    setKirim(true)
    setGalat(null)
    try {
      const baru = await aksi()
      if (saya !== urut.current) return
      setData(baru) // samakan dengan nilai dari server
      setDialog(null)
      setAlasan('')
    } catch (e) {
      if (saya !== urut.current) return
      if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
      else {
        setGalat(e instanceof GalatAksi ? e.message : 'Gagal menyimpan. Periksa koneksi lalu coba lagi.')
        if (e instanceof GalatAksi && e.status === 409) {
          setDialog(null) // pesan tampil dekat tombol aksi
          setUlang((n) => n + 1) // muat ulang status terbaru
        }
      }
    } finally {
      sedang.current = false
      if (saya === urut.current) setKirim(false)
    }
  }

  const kembali = (
    <Link to="/admin/penginapan" className="sentuh inline-flex h-8 items-center gap-1.5 rounded-md text-sm text-muted transition-colors duration-150 ease-out hover:text-fg">
      <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke daftar
    </Link>
  )

  if (hilang)
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {kembali}
        <p role="alert" className="rounded-xl border bg-surface p-8 text-center text-sm">
          Penginapan tidak ditemukan.
        </p>
      </div>
    )

  if (gagal)
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {kembali}
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center">
          <TriangleAlert className="size-6 text-danger" />
          <p className="text-sm">Data penginapan gagal dimuat.</p>
          <button
            type="button"
            onClick={() => {
              setGagal(false)
              setUlang((n) => n + 1)
            }}
            className={tombolBiasa}
          >
            <RotateCw className="size-4" /> Coba lagi
          </button>
        </div>
      </div>
    )

  if (!data)
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {kembali}
        <SkeletonTinjau />
      </div>
    )

  const lengkap = data.missing.length === 0
  const tutup = () => {
    if (kirim) return
    setDialog(null)
    setGalat(null)
  }
  const tombolBatal = (
    <button type="button" onClick={tutup} disabled={kirim} className={tombolBiasa}>
      Batal
    </button>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {kembali}

      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-semibold">{data.name}</h1>
          <LabelStatus status={data.status} label={data.status_label} />
        </div>
        <p className="text-xs text-muted">
          Diajukan <time dateTime={data.submitted_at}>{formatTanggal(data.submitted_at)}</time>
          {data.published_at && (
            <>
              {' · '}Terbit <time dateTime={data.published_at}>{formatTanggal(data.published_at)}</time>
            </>
          )}
        </p>
      </header>

      {data.rejection_reason && (
        <Bagian judul="Alasan penolakan">
          <p className="text-sm">{data.rejection_reason}</p>
        </Bagian>
      )}

      <Bagian judul="Info">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">Kategori</dt>
            <dd>{data.category.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Kawasan</dt>
            <dd>{data.location.name}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted">Alamat</dt>
            <dd>{data.address ?? '-'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted">Deskripsi</dt>
            <dd className="whitespace-pre-line">{data.description ?? '-'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted">Google Maps</dt>
            <dd>
              {mapsAman(data.maps_url) ? (
                <a href={data.maps_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-accent hover:underline">
                  <MapPin className="size-4" aria-hidden="true" /> Buka di Maps
                </a>
              ) : (
                '-'
              )}
            </dd>
          </div>
        </dl>
      </Bagian>

      <Bagian judul="Kontak">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">Penanggung jawab</dt>
            <dd>{data.contact_name}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">WhatsApp</dt>
            <dd>
              <a
                href={`https://wa.me/${data.whatsapp_number.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Hubungi ${data.contact_name} lewat WhatsApp`}
                className="inline-flex items-center gap-1.5 text-accent hover:underline"
              >
                <MessageCircle className="size-4" aria-hidden="true" /> {data.whatsapp_number}
              </a>
            </dd>
          </div>
        </dl>
      </Bagian>

      <PanelFoto idPenginapan={data.id} fotoPenginapan={data.photos} kamar={data.room_types} onSesiHabis={() => navigate('/admin/login', { replace: true })} onBerubah={segarkan} />

      <Bagian judul="Fasilitas">
        {data.facilities.length === 0 ? <p className="text-sm text-muted">Belum ada fasilitas.</p> : <DaftarFasilitas items={data.facilities} label="Fasilitas penginapan" />}
      </Bagian>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Tipe kamar</h2>
        {data.room_types.map((k) => (
          <KartuKamar key={k.id} kamar={k} hari="" labelHari={labelHari} />
        ))}
      </section>

      <footer className="space-y-3 border-t pt-4">
        {!lengkap && (
          <div role="note" className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
            <p className="font-medium">Belum lengkap:</p>
            <ul className="mt-1 list-inside list-disc">
              {data.missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
        {galat && !dialog && (
          <p role="alert" className="text-sm text-danger">
            {galat}
          </p>
        )}
        {/* Maks. 2 tombol: aksi status utama + Ubah; sisanya (Tolak, Hapus) di menu ⋮. */}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <MenuAksi disabled={kirim}>
            {(tutupMenu) => (
              <>
                {data.status === 'pending' && (
                  <ItemMenu
                    onClick={() => {
                      tutupMenu()
                      setDialog('tolak')
                    }}
                  >
                    <Ban className="size-4" aria-hidden="true" /> Tolak
                  </ItemMenu>
                )}
                <ItemMenu
                  bahaya
                  onClick={() => {
                    tutupMenu()
                    setDialog('hapus')
                  }}
                >
                  <Trash2 className="size-4" aria-hidden="true" /> Hapus
                </ItemMenu>
              </>
            )}
          </MenuAksi>
          <Link to={`/admin/penginapan/${data.id}/ubah`} aria-disabled={kirim} tabIndex={kirim ? -1 : undefined} className={`${tombolBiasa} ${kirim ? 'pointer-events-none opacity-50' : ''}`}>
            <Pencil className="size-4" aria-hidden="true" /> Ubah
          </Link>
          {(data.status === 'published' || data.status === 'rejected') && (
            <button type="button" onClick={() => setDialog('draft')} disabled={kirim} className={tombolBiasa}>
              <FileEdit className="size-4" aria-hidden="true" /> {data.status === 'published' ? 'Tarik ke draft' : 'Pindah ke draft'}
            </button>
          )}
          {(data.status === 'pending' || data.status === 'draft') && (
            <button type="button" onClick={() => jalankan(() => publikasikan(data.id))} disabled={kirim || !lengkap} className={tombolUtama}>
              {kirim && !dialog ? <Spinner /> : <CircleCheck className="size-4" aria-hidden="true" />} Publikasikan
            </button>
          )}
        </div>
      </footer>

      {dialog === 'tolak' && (
        <Dialog judul="Tolak pengajuan" onTutup={tutup}>
          <AreaIsian
            label="Alasan penolakan"
            value={alasan}
            onChange={(v) => {
              setAlasan(v)
              setGalat(null)
            }}
            maxLength={MAKS_ALASAN}
            bantuan={`${alasan.length}/${MAKS_ALASAN}`}
            galat={galat ?? undefined}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {tombolBatal}
            <button type="button" onClick={() => jalankan(() => tolak(data.id, alasan))} disabled={kirim} className={tombolBahaya}>
              {kirim && <Spinner />} Tolak
            </button>
          </div>
        </Dialog>
      )}

      {dialog === 'hapus' && (
        <DialogHapus nama={data.name} onHapus={() => hapusPenginapan(data.id)} onTutup={tutup} onSelesai={() => navigate('/admin/penginapan')} onSesiHabis={() => navigate('/admin/login', { replace: true })} />
      )}

      {dialog === 'draft' && (
        <Dialog judul={data.status === 'published' ? 'Tarik ke draft?' : 'Pindah ke draft?'} onTutup={tutup}>
          <p className="text-sm text-muted">
            {data.status === 'published' ? 'Penginapan tidak lagi tampil di katalog publik.' : 'Penginapan dipindah ke draft dan bisa dipublikasikan lagi.'}
          </p>
          {galat && (
            <p role="alert" className="text-sm text-danger">
              {galat}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {tombolBatal}
            <button type="button" onClick={() => jalankan(() => keDraft(data.id))} disabled={kirim} className={tombolUtama}>
              {kirim && <Spinner />} {data.status === 'published' ? 'Tarik ke draft' : 'Pindah ke draft'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
