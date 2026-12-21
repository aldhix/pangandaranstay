import { EllipsisVertical } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/** Menu titik tiga (⋮) untuk aksi yang jarang dipakai. Isi: `ItemMenu`. Escape / klik di luar menutup. */
export function MenuAksi({ label = 'Aksi lain', disabled, children }: { label?: string; disabled?: boolean; children: (tutup: () => void) => ReactNode }) {
  const [buka, setBuka] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const idMenu = useId()

  useEffect(() => {
    if (!buka) return
    const luar = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setBuka(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setBuka(false)
    document.addEventListener('mousedown', luar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', luar)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={buka}
        aria-controls={buka ? idMenu : undefined}
        disabled={disabled}
        onClick={() => setBuka((b) => !b)}
        className="sentuh inline-flex size-9 items-center justify-center rounded-md border bg-surface transition-colors duration-150 ease-out hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <EllipsisVertical className="size-4" aria-hidden="true" />
      </button>
      {buka && (
        <div id={idMenu} role="menu" aria-label={label} className="absolute bottom-full right-0 z-40 mb-1 min-w-40 rounded-md border bg-surface p-1 shadow-lg sm:bottom-auto sm:top-full sm:mb-0 sm:mt-1">
          {children(() => setBuka(false))}
        </div>
      )}
    </div>
  )
}

export function ItemMenu({ onClick, bahaya, children }: { onClick: () => void; bahaya?: boolean; children: ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={`sentuh flex h-9 w-full items-center gap-2 rounded px-3 text-left text-sm transition-colors duration-150 hover:bg-surface-2 ${bahaya ? 'text-danger' : ''}`}>
      {children}
    </button>
  )
}
