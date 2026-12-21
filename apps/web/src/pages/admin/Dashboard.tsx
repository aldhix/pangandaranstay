import { CircleX, FilePen, Globe, Inbox, RotateCw, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ambilDashboard, GalatSesi, type DashboardAdmin, type StatusPenginapan } from '../../api/admin.ts'
import { formatTanggal } from '../../components/format.ts'
import { Skeleton } from '../../components/Skeleton.tsx'

const ikonStatus: Record<StatusPenginapan, typeof Inbox> = { pending: Inbox, published: Globe, draft: FilePen, rejected: CircleX }

function SkeletonDashboard() {
  return (
    <div data-testid="skeleton-dashboard" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-3 rounded-xl border bg-surface p-4">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-7 w-1/3" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border bg-surface p-4">
        <Skeleton className="h-4 w-40" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardAdmin | null>(null)
  const [gagal, setGagal] = useState(false)
  const [ulang, setUlang] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    ambilDashboard(ctrl.signal)
      .then(setData)
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
        else setGagal(true)
      })
    return () => ctrl.abort()
  }, [ulang, navigate])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <p className="text-xs text-muted">Ringkasan penginapan dan pengajuan yang perlu ditinjau.</p>
      </div>

      {gagal ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-8 text-center">
          <TriangleAlert className="size-6 text-danger" />
          <p className="text-sm">Data dashboard gagal dimuat.</p>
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
      ) : !data ? (
        <SkeletonDashboard />
      ) : (
        <>
          <section aria-label="Jumlah penginapan per status" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.counts.map(({ status, label, total }) => {
              const Ikon = ikonStatus[status]
              const utama = status === 'pending'
              return (
                <Link
                  key={status}
                  to={`/admin/penginapan?status=${status}`}
                  data-testid={`jumlah-${status}`}
                  className={`block rounded-xl border bg-surface p-4 transition-colors duration-150 ease-out hover:bg-surface-2 focus-visible:outline-accent ${utama ? 'border-accent ring-1 ring-accent' : ''}`}
                >
                  <p className={`flex items-center gap-2 text-xs ${utama ? 'font-medium text-accent' : 'text-muted'}`}>
                    <Ikon className="size-4" /> {label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums">{total}</p>
                </Link>
              )
            })}
          </section>

          <section className="rounded-xl border bg-surface">
            <h2 className="border-b px-4 py-3 text-sm font-semibold">Pengajuan terbaru</h2>
            {data.recent.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-muted">
                <Inbox className="size-6" />
                <p className="text-sm">Belum ada pengajuan.</p>
              </div>
            ) : (
              <ul className="divide-y">
                {data.recent.map((p) => (
                  <li key={p.id}>
                    <Link to={`/admin/penginapan/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 ease-out hover:bg-surface-2 focus-visible:outline-accent">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted">{p.location}</p>
                    </div>
                    <time dateTime={p.submitted_at} className="shrink-0 text-xs text-muted tabular-nums">
                      {formatTanggal(p.submitted_at)}
                    </time>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
