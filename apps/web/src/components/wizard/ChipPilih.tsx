import type { OpsiItem } from '../../types/api.ts'

/** Chip fasilitas: tombol asli dengan aria-pressed. */
export function ChipPilih({ label, opsi, value, onChange }: { label: string; opsi: OpsiItem[]; value: string[]; onChange: (v: string[]) => void }) {
  const alih = (key: string) => onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key])
  return (
    <div role="group" aria-label={label} className="md:col-span-2">
      <p className="mb-1 text-xs font-medium">
        {label}
        <span className="ml-1 font-normal text-muted">(opsional)</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {opsi.map((o) => {
          const aktif = value.includes(o.key)
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={aktif}
              onClick={() => alih(o.key)}
              className={`sentuh h-8 rounded-full border px-3 text-sm transition-colors duration-150 ease-out ${aktif ? 'border-accent bg-accent text-accent-fg' : 'bg-surface hover:border-accent'}`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
