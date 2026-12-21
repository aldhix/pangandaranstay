import { Inbox, Loader2, Pencil, Plus, RotateCw, Search, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { GalatAksi, GalatSesi } from '../../api/admin.ts'
import { ambilAcuan, hapusAcuan, simpanAcuan, type Acuan, type JenisAcuan } from '../../api/kategoriKawasan.ts'
import { Dialog } from '../../components/Dialog.tsx'
import { Skeleton } from '../../components/Skeleton.tsx'
import { Isian } from '../../components/wizard/Isian.tsx'

const tab: { nilai: JenisAcuan; label: string; satuan: string }[] = [
  { nilai: 'categories', label: 'Kategori', satuan: 'kategori' },
  { nilai: 'locations', label: 'Kawasan', satuan: 'kawasan' },
]

const tombolDasar = 'sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50'
const tombolUtama = `${tombolDasar} bg-accent text-accent-fg hover:opacity-90 active:opacity-80`
const tombolBiasa = `${tombolDasar} border bg-surface hover:bg-surface-2`
const tombolBahaya = `${tombolDasar} bg-danger text-accent-fg hover:opacity-90 active:opacity-80`
const tombolIkon = 'sentuh inline-grid size-8 place-items-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-50'

const Spinner = () => <Loader2 className="size-4 animate-spin" aria-hidden="true" />

function SkeletonBaris() {
  return (
    <div data-testid="skeleton-acuan" className="divide-y rounded-xl border bg-surface">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 p-3">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="ml-auto h-4 w-16" />
          <Skeleton className="size-8" />
        </div>
      ))}
    </div>
  )
}

type Dialognya = { jenis: 'simpan'; data?: Acuan } | { jenis: 'hapus'; data: Acuan } | null

export default function KategoriKawasan() {
  const navigate = useNavigate()
  const [query, setQuery] = useSearchParams()
  const jenis: JenisAcuan = query.get('tab') === 'locations' ? 'locations' : 'categories'
  const info = tab.find((t) => t.nilai === jenis)!

  const [cari, setCari] = useState('')
  const [search, setSearch] = useState('')
  const [ulang, setUlang] = useState(0)
  const [gagal, setGagal] = useState(false)
  const [respons, setRespons] = useState<{ kunci: string; data: Acuan[] } | null>(null)
  const kunci = JSON.stringify([jenis, search, ulang])
  const hasil = respons?.kunci === kunci ? respons.data : null

  const [dialog, setDialog] = useState<Dialognya>(null)
  const [nama, setNama] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [kirim, setKirim] = useState(false)
  const sedangKirim = useRef(false)

  // Kotak cari: kirim ke API setelah jeda singkat.
  useEffect(() => {
    const t = setTimeout(() => setSearch(cari.trim()), 300)
    return () => clearTimeout(t)
  }, [cari])

  // Balasan lama dibuang bila tab/cari berubah lebih dulu.
  useEffect(() => {
    const henti = new AbortController()
    ambilAcuan(jenis, search, henti.signal)
      .then((data) => setRespons({ kunci, data }))
      .catch((e: unknown) => {
        if (henti.signal.aborted) return
        if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
        else setGagal(true)
      })
    return () => henti.abort()
  }, [jenis, search, kunci, navigate])

  const gantiTab = (nilai: JenisAcuan) => {
    setGagal(false)
    setCari('')
    setSearch('')
    setQuery(nilai === 'categories' ? {} : { tab: nilai }, { replace: true })
  }

  const buka = (d: NonNullable<Dialognya>) => {
    setDialog(d)
    setNama(d.jenis === 'simpan' ? (d.data?.name ?? '') : '')
    setGalat(null)
  }
  const tutup = () => {
    if (sedangKirim.current) return
    setDialog(null)
    setGalat(null)
  }

  const jalankan = async (aksi: () => Promise<unknown>, gagalUmum = 'Gagal menyimpan. Coba lagi.') => {
    if (sedangKirim.current) return
    sedangKirim.current = true
    setKirim(true)
    try {
      await aksi()
      sedangKirim.current = false
      setKirim(false)
      setDialog(null)
      setUlang((n) => n + 1)
    } catch (e) {
      if (e instanceof GalatSesi) return navigate('/admin/login', { replace: true })
      setGalat(e instanceof GalatAksi && e.status < 500 ? e.message : gagalUmum)
      // 409: data berubah di tab lain → angka "Dipakai" dimuat ulang.
      if (e instanceof GalatAksi && e.status === 409) setUlang((n) => n + 1)
      sedangKirim.current = false
      setKirim(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Kategori & Kawasan</h1>
        <p className="text-xs text-muted">Pilihan yang dipakai di data penginapan dan filter katalog.</p>
      </div>

      <div role="tablist" aria-label="Jenis data" className="flex gap-1 border-b">
        {tab.map((t) => (
          <button
            key={t.nilai}
            type="button"
            role="tab"
            aria-selected={jenis === t.nilai}
            onClick={() => gantiTab(t.nilai)}
            className={`sentuh -mb-px h-9 shrink-0 border-b-2 px-3 text-sm transition-colors duration-150 ease-out ${
              jenis === t.nilai ? 'border-accent font-medium text-accent' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label={`Cari ${info.satuan}`}
            placeholder={`Cari ${info.satuan}`}
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="h-9 w-full rounded-full border bg-surface pl-9 pr-3 text-sm transition-colors duration-150 ease-out placeholder:text-muted hover:border-accent focus-visible:outline-accent"
          />
        </div>
        <button type="button" onClick={() => buka({ jenis: 'simpan' })} className={`${tombolUtama} ml-auto`}>
          <Plus className="size-4" /> Tambah
        </button>
      </div>

      {gagal ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center">
          <TriangleAlert className="size-6 text-danger" />
          <p className="text-sm">Data gagal dimuat.</p>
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
      ) : !hasil ? (
        <SkeletonBaris />
      ) : hasil.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border bg-surface p-8 text-center text-muted">
          <Inbox className="size-6" />
          <p className="text-sm">{search ? `Tidak ada ${info.satuan} yang cocok.` : 'Belum ada data.'}</p>
        </div>
      ) : (
        <div className="overflow-clip rounded-xl border bg-surface">
          <table className="w-full text-sm">
            <thead className="sticky top-14 z-10 bg-surface-2 text-left text-xs text-muted">
              <tr>
                <th className="h-9 px-3 font-medium">Nama</th>
                <th className="px-3 font-medium">Dipakai</th>
                <th className="w-20 px-3">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {hasil.map((a) => {
                const dipakai = a.accommodations_count > 0
                const alasan = dipakai ? `Masih dipakai ${a.accommodations_count} penginapan` : `Hapus ${a.name}`
                return (
                  <tr key={a.id} className="transition-colors duration-150 ease-out hover:bg-surface-2">
                    <td className="h-10 px-3 font-medium">{a.name}</td>
                    <td className="px-3 text-muted tabular-nums">{a.accommodations_count} penginapan</td>
                    <td className="px-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" title={`Ubah ${a.name}`} aria-label={`Ubah ${a.name}`} onClick={() => buka({ jenis: 'simpan', data: a })} className={tombolIkon}>
                          <Pencil className="size-4" />
                        </button>
                        {/* Pembungkus agar tooltip tetap muncul saat tombol nonaktif. */}
                        <span title={alasan}>
                          <button type="button" aria-label={alasan} disabled={dipakai} onClick={() => buka({ jenis: 'hapus', data: a })} className={`${tombolIkon} hover:text-danger`}>
                            <Trash2 className="size-4" />
                          </button>
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.jenis === 'simpan' && (
        <Dialog judul={`${dialog.data ? 'Ubah' : 'Tambah'} ${info.satuan}`} onTutup={tutup}>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              jalankan(() => simpanAcuan(jenis, nama, dialog.data?.id))
            }}
            className="space-y-4"
          >
            <Isian
              label="Nama"
              value={nama}
              onChange={(v) => {
                setNama(v)
                setGalat(null)
              }}
              maxLength={100}
              placeholder={jenis === 'categories' ? 'mis. Homestay' : 'mis. Batu Karas'}
              galat={galat ?? undefined}
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={tutup} disabled={kirim} className={tombolBiasa}>
                Batal
              </button>
              <button type="submit" disabled={kirim} className={tombolUtama}>
                {kirim && <Spinner />} Simpan
              </button>
            </div>
          </form>
        </Dialog>
      )}

      {dialog?.jenis === 'hapus' && (
        <Dialog judul={`Hapus ${info.satuan}?`} onTutup={tutup}>
          <p className="text-sm text-muted">
            <span className="font-medium text-fg">{dialog.data.name}</span> akan dihapus dari pilihan.
          </p>
          {galat && (
            <p role="alert" className="text-sm text-danger">
              {galat}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={tutup} disabled={kirim} className={tombolBiasa}>
              Batal
            </button>
            <button type="button" onClick={() => jalankan(() => hapusAcuan(jenis, dialog.data.id), 'Gagal menghapus. Coba lagi.')} disabled={kirim} className={tombolBahaya}>
              {kirim && <Spinner />} Hapus
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
