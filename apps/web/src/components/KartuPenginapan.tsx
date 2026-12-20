import { ImageOff, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import type { Penginapan } from '../types/api.ts'
import { formatRupiah } from './format.ts'

export function KartuPenginapan({ item }: { item: Penginapan }) {
  // Filter jenis hari aktif (day_type terisi) dibawa ke detail agar tarifnya disorot.
  const tujuan = `/penginapan/${item.slug}${item.day_type ? `?hari=${encodeURIComponent(item.day_type.key)}` : ''}`
  return (
    <Link to={tujuan} state={{ dariKatalog: true }} className="block rounded-xl">
    <article className="group overflow-hidden rounded-xl border bg-surface shadow-sm transition-shadow duration-200 ease-out hover:shadow-md">
      <div className="relative overflow-hidden bg-surface-2">
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div data-testid="gambar-kosong" className="flex aspect-[4/3] w-full items-center justify-center bg-surface-2 text-muted">
            <ImageOff className="size-8" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium backdrop-blur">
          {item.category.name}
        </span>
      </div>
      <div className="p-4">
        <h3 className="truncate text-base font-semibold tracking-tight">{item.name}</h3>
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
          <MapPin className="size-3.5 shrink-0" />
          {item.location.name}
        </p>
        <p className="mt-2 text-sm">
          {item.day_type ? (
            <span className="text-xs text-muted">{item.day_type.label} </span>
          ) : (
            <span className="text-xs text-muted">mulai </span>
          )}
          <span className="font-semibold tabular-nums">{formatRupiah(item.price_from)}</span>
          <span className="text-xs text-muted"> /malam</span>
        </p>
      </div>
    </article>
    </Link>
  )
}
