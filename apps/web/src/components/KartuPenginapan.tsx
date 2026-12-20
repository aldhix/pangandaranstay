import { MapPin } from 'lucide-react'
import type { Penginapan } from '../types/api.ts'

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export function KartuPenginapan({ item }: { item: Penginapan }) {
  return (
    <article className="group overflow-hidden rounded-xl border bg-surface transition-colors duration-200 ease-out hover:border-accent">
      <div className="relative overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="aspect-[4/3] w-full bg-surface-2 object-cover transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium backdrop-blur">
          {item.category.name}
        </span>
      </div>
      <div className="p-4">
        <h3 className="truncate text-base font-semibold">{item.name}</h3>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted">
          <MapPin className="size-3.5 shrink-0" />
          {item.location.name}
        </p>
        <div className="mt-3 flex items-baseline gap-1 border-t pt-3">
          <span className="text-xs text-muted">mulai</span>
          <span className="text-base font-semibold text-accent tabular-nums">
            {rupiah.format(item.price_from).replace(/\s/g, '')}
          </span>
          <span className="text-xs text-muted">/malam</span>
        </div>
      </div>
    </article>
  )
}
