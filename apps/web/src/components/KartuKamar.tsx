import { Users } from 'lucide-react'
import type { OpsiItem, TipeKamar } from '../types/api.ts'
import { formatRupiah } from './format.ts'
import { DaftarFasilitas } from './LabelFasilitas.tsx'

/** Satu tipe kamar: foto (opsional), kapasitas, fasilitas, 3 tarif. `hari` = kunci tarif yang disorot. */
export function KartuKamar({ kamar, hari, labelHari }: { kamar: TipeKamar; hari: string; labelHari: OpsiItem[] }) {
  const foto = kamar.images[0]
  return (
    <article className="overflow-hidden rounded-xl border bg-surface shadow-sm sm:flex">
      {foto && <img src={foto} alt={`Kamar ${kamar.name}`} loading="lazy" className="aspect-[3/2] w-full object-cover sm:aspect-auto sm:w-48 sm:shrink-0" />}
      <div className="min-w-0 flex-1 space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold tracking-tight">{kamar.name}</h3>
          <p className="flex items-center gap-1 text-xs text-muted">
            <Users className="size-3.5" aria-hidden="true" />
            {kamar.capacity === null ? 'Kapasitas -' : `Maks. ${kamar.capacity} tamu`}
          </p>
        </div>
        <DaftarFasilitas items={kamar.facilities} label={`Fasilitas kamar ${kamar.name}`} />
        <dl className="grid grid-cols-3 gap-2">
          {labelHari.map((h) => {
            const aktif = h.key === hari
            const harga = kamar.prices[h.key as keyof TipeKamar['prices']]
            return (
              <div
                key={h.key}
                aria-current={aktif ? 'true' : undefined}
                className={`rounded-md border px-2 py-1.5 transition-colors duration-150 ease-out ${aktif ? 'border-accent bg-accent/10' : 'bg-surface'}`}
              >
                <dt className={`text-xs ${aktif ? 'font-medium text-accent' : 'text-muted'}`}>{h.label}</dt>
                <dd className="text-sm font-semibold tabular-nums">{harga === undefined || harga === null ? '-' : formatRupiah(harga)}</dd>
              </div>
            )
          })}
        </dl>
      </div>
    </article>
  )
}
