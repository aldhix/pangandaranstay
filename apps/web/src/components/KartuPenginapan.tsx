import type { Penginapan } from '../types/api.ts'

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export function KartuPenginapan({ item }: { item: Penginapan }) {
  return (
    <article className="overflow-hidden rounded-xl border bg-surface">
      <img
        src={item.image}
        alt={item.name}
        loading="lazy"
        className="aspect-[4/3] w-full bg-surface-2 object-cover"
      />
      <div className="space-y-1 p-4">
        <h3 className="truncate text-base font-semibold">{item.name}</h3>
        <p className="truncate text-xs text-muted">
          {item.category.name} · {item.location.name}
        </p>
        <p className="pt-1 text-sm">
          <span className="text-xs text-muted">mulai </span>
          <span className="font-semibold tabular-nums">{rupiah.format(item.price_from).replace(/\s/g, '')}</span>
          <span className="text-xs text-muted">/malam</span>
        </p>
      </div>
    </article>
  )
}
