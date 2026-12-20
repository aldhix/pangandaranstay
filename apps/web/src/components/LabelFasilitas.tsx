import type { OpsiItem } from '../types/api.ts'

export function DaftarFasilitas({ items, label }: { items: OpsiItem[]; label: string }) {
  if (items.length === 0) return null
  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((f) => (
        <li key={f.key} className="rounded-full border bg-surface-2 px-2.5 py-1 text-xs">
          {f.label}
        </li>
      ))}
    </ul>
  )
}
