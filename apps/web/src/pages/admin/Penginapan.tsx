import { ChevronLeft, ChevronRight, Inbox, Plus, RotateCw, Search, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ambilPenginapanAdmin, GalatSesi } from '../../api/admin.ts'
import { ambilOpsiFilter } from '../../api/katalog.ts'
import { formatTanggal } from '../../components/format.ts'
import { LabelStatus, labelStatus } from '../../components/LabelStatus.tsx'
import { Pilih } from '../../components/Pilih.tsx'
import { Skeleton } from '../../components/Skeleton.tsx'
import type { MetaHalaman, ParamPenginapanAdmin, PenginapanAdminRingkas, PilihanKatalog, StatusAdmin } from '../../types/api.ts'

const tab: { nilai: StatusAdmin | 'all'; label: string }[] = [
  { nilai: 'pending', label: labelStatus.pending },
  { nilai: 'published', label: labelStatus.published },
  { nilai: 'draft', label: labelStatus.draft },
  { nilai: 'rejected', label: labelStatus.rejected },
  { nilai: 'all', label: 'Semua' },
]
const nilaiTab = tab.map((t) => t.nilai)

function SkeletonBaris() {
  return (
    <div data-testid="skeleton-daftar" className="divide-y rounded-xl border bg-surface">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-4 p-3">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="hidden h-4 w-1/6 md:block" />
          <Skeleton className="ml-auto h-6 w-24 rounded-full" />
        </div>
      ))}
    </div>
  )
}

export default function Penginapan() {
  const navigate = useNavigate()
  const [query, setQuery] = useSearchParams()
  const statusQ = query.get('status') as StatusAdmin | 'all' | null
  const status = statusQ && nilaiTab.includes(statusQ) ? statusQ : 'pending'
  const search = query.get('search') ?? ''
  const category = query.get('category') ?? ''
  const location = query.get('location') ?? ''
  const page = Math.max(1, Number(query.get('page')) || 1)

  const [gagal, setGagal] = useState(false)
  const [ulang, setUlang] = useState(0)
  const [cari, setCari] = useState(search)
  const [pilihan, setPilihan] = useState<PilihanKatalog | null>(null)
  const [respons, setHasil] = useState<{ kunci: string; data: PenginapanAdminRingkas[]; meta: MetaHalaman } | null>(null)
  const kunci = JSON.stringify([status, search, category, location, page, ulang])
  // Hasil milik filter lain = masih memuat (skeleton).
  const hasil = respons?.kunci === kunci ? respons : null

  const ubah = (perubahan: Record<string, string>) =>
    setQuery(
      (lama) => {
        const baru = new URLSearchParams(lama)
        for (const [k, v] of Object.entries(perubahan)) {
          if (v) baru.set(k, v)
          else baru.delete(k)
        }
        if (!('page' in perubahan)) baru.delete('page')
        return baru
      },
      { replace: true },
    )

  // Kotak cari: tulis ke URL setelah jeda singkat; timer dilepas saat ditutup.
  useEffect(() => {
    if (cari.trim() === search) return
    const t = setTimeout(() => ubah({ search: cari.trim() }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cari, search])

  useEffect(() => {
    ambilOpsiFilter()
      .then(setPilihan)
      .catch(() => setPilihan({ categories: [], locations: [] }))
  }, [])

  // Balasan lama dibuang bila filter berubah lebih dulu.
  useEffect(() => {
    let batal = false
    const params: ParamPenginapanAdmin = { status, search, category, location, page }
    ambilPenginapanAdmin(params)
      .then((r) => !batal && setHasil({ kunci, ...r }))
      .catch((e: unknown) => {
        if (batal) return
        if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
        else setGagal(true)
      })
    return () => {
      batal = true
    }
  }, [status, search, category, location, page, ulang, kunci, navigate])

  const muat = (perubahan: Record<string, string>) => {
    setGagal(false)
    ubah(perubahan)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">Penginapan</h1>
          <p className="text-xs text-muted">Tinjau pengajuan dan kelola status penginapan.</p>
        </div>
        <Link to="/admin/penginapan/baru" className="sentuh inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90 active:opacity-80">
          <Plus className="size-4" aria-hidden="true" /> Tambah penginapan
        </Link>
      </div>

      <div role="tablist" aria-label="Status penginapan" className="flex gap-1 overflow-x-auto border-b">
        {tab.map((t) => (
          <button
            key={t.nilai}
            type="button"
            role="tab"
            aria-selected={status === t.nilai}
            onClick={() => muat({ status: t.nilai === 'pending' ? '' : t.nilai })}
            className={`sentuh -mb-px h-9 shrink-0 border-b-2 px-3 text-sm transition-colors duration-150 ease-out ${
              status === t.nilai ? 'border-accent font-medium text-accent' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari nama penginapan"
            placeholder="Cari nama penginapan"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="h-9 w-full rounded-full border bg-surface pl-9 pr-3 text-sm transition-colors duration-150 ease-out placeholder:text-muted hover:border-accent focus-visible:outline-accent"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Pilih label="Kategori" value={category} onChange={(v) => muat({ category: v })} className="sm:w-44">
            <option value="">Semua kategori</option>
            {pilihan?.categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </Pilih>
          <Pilih label="Kawasan" value={location} onChange={(v) => muat({ location: v })} className="sm:w-44">
            <option value="">Semua kawasan</option>
            {pilihan?.locations.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {l.name}
              </option>
            ))}
          </Pilih>
        </div>
      </div>

      {gagal ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center">
          <TriangleAlert className="size-6 text-danger" />
          <p className="text-sm">Daftar penginapan gagal dimuat.</p>
          <button
            type="button"
            onClick={() => {
              setGagal(false)
              setUlang((n) => n + 1)
            }}
            className="sentuh inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm transition-colors duration-150 ease-out hover:bg-surface-2"
          >
            <RotateCw className="size-4" /> Coba lagi
          </button>
        </div>
      ) : !hasil ? (
        <SkeletonBaris />
      ) : hasil.data.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border bg-surface p-8 text-center text-muted">
          <Inbox className="size-6" />
          <p className="text-sm">Belum ada penginapan.</p>
        </div>
      ) : (
        <>
          <div className="overflow-clip rounded-xl border bg-surface">
            <table className="w-full text-sm">
              <thead className="sticky top-14 z-10 hidden bg-surface-2 text-left text-xs text-muted md:table-header-group">
                <tr>
                  <th className="h-9 px-3 font-medium">Nama</th>
                  <th className="px-3 font-medium">Kategori</th>
                  <th className="px-3 font-medium">Kawasan</th>
                  <th className="px-3 font-medium">Status</th>
                  <th className="px-3 font-medium">Diajukan</th>
                </tr>
              </thead>
              <tbody className="block divide-y md:table-row-group">
                {hasil.data.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/admin/penginapan/${p.id}`)}
                    className="relative flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 p-3 transition-colors duration-150 ease-out hover:bg-surface-2 md:table-row md:p-0"
                  >
                    <td className="w-full font-medium md:table-cell md:h-10 md:w-auto md:px-3">
                      <Link to={`/admin/penginapan/${p.id}`} onClick={(e) => e.stopPropagation()} className="hover:text-accent focus-visible:outline-accent">
                        {p.name}
                      </Link>
                    </td>
                    <td className="text-xs text-muted md:table-cell md:px-3 md:text-sm md:text-fg">{p.category.name}</td>
                    <td className="text-xs text-muted md:table-cell md:px-3 md:text-sm md:text-fg">{p.location.name}</td>
                    <td className="md:table-cell md:px-3">
                      <LabelStatus status={p.status} label={p.status_label} />
                    </td>
                    <td className="ml-auto text-xs text-muted tabular-nums md:ml-0 md:table-cell md:px-3 md:text-sm md:text-fg">
                      <time dateTime={p.submitted_at}>{formatTanggal(p.submitted_at)}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Halaman" className="flex items-center justify-between gap-2 text-xs text-muted">
            <span className="tabular-nums">
              {hasil.meta.total} penginapan · Halaman {hasil.meta.current_page} dari {hasil.meta.last_page}
            </span>
            <span className="flex gap-1">
              <button
                type="button"
                title="Halaman sebelumnya"
                aria-label="Halaman sebelumnya"
                disabled={hasil.meta.current_page <= 1}
                onClick={() => muat({ page: String(hasil.meta.current_page - 1) })}
                className="sentuh inline-grid size-8 place-items-center rounded-md border bg-surface text-fg transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                title="Halaman berikutnya"
                aria-label="Halaman berikutnya"
                disabled={hasil.meta.current_page >= hasil.meta.last_page}
                onClick={() => muat({ page: String(hasil.meta.current_page + 1) })}
                className="sentuh inline-grid size-8 place-items-center rounded-md border bg-surface text-fg transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronRight className="size-4" />
              </button>
            </span>
          </nav>
        </>
      )}
    </div>
  )
}
