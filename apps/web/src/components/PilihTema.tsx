import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { bacaTema, gantiTema, type Tema } from '../tema.ts'

const pilihanTema: { nilai: Tema; label: string; Ikon: typeof Sun }[] = [
  { nilai: 'terang', label: 'Terang', Ikon: Sun },
  { nilai: 'gelap', label: 'Gelap', Ikon: Moon },
  { nilai: 'sistem', label: 'Sistem', Ikon: Monitor },
]

// Satu tombol ikon + menu kecil (Terang / Gelap / Sistem).
export function PilihTema({ className = '' }: { className?: string }) {
  const [tema, setTema] = useState<Tema>(bacaTema)
  const [buka, setBuka] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const Ikon = pilihanTema.find((p) => p.nilai === tema)?.Ikon ?? Monitor

  useEffect(() => {
    if (!buka) return
    const tutupLuar = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setBuka(false)
    }
    const tutupEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('pointerdown', tutupLuar)
    document.addEventListener('keydown', tutupEsc)
    return () => {
      document.removeEventListener('pointerdown', tutupLuar)
      document.removeEventListener('keydown', tutupEsc)
    }
  }, [buka])

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        title="Ganti tema"
        aria-label="Ganti tema"
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={() => setBuka((b) => !b)}
        className="sentuh inline-flex size-9 items-center justify-center rounded-full border text-muted transition-colors duration-150 ease-out hover:bg-surface-2 hover:text-fg"
      >
        <Ikon className="size-4" />
      </button>
      {buka && (
        <div role="menu" aria-label="Tema" className="absolute right-0 z-20 mt-2 w-36 rounded-lg border bg-surface p-1 shadow-lg">
          {pilihanTema.map(({ nilai, label, Ikon: I }) => (
            <button
              key={nilai}
              type="button"
              role="menuitemradio"
              aria-checked={tema === nilai}
              onClick={() => {
                gantiTema(nilai)
                setTema(nilai)
                setBuka(false)
              }}
              className="sentuh flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 ease-out hover:bg-surface-2"
            >
              <I className="size-4 text-muted" />
              <span className="flex-1 text-left">{label}</span>
              {tema === nilai && <Check className="size-4 text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
