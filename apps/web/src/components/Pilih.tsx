import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

// Daftar pilih asli (keyboard & HP tetap jalan) dengan panah rapi.
export function Pilih({
  label,
  value,
  onChange,
  className = '',
  children,
}: {
  label: string
  value: string
  onChange: (nilai: string) => void
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full cursor-pointer appearance-none truncate rounded-full border bg-surface pl-4 pr-9 text-sm transition-colors duration-150 ease-out hover:border-accent focus-visible:outline-accent"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  )
}
