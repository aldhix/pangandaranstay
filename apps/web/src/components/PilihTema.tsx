import { Monitor, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { bacaTema, gantiTema, type Tema } from '../tema.ts'

const pilihanTema: { nilai: Tema; label: string; Ikon: typeof Sun }[] = [
  { nilai: 'terang', label: 'Tema terang', Ikon: Sun },
  { nilai: 'gelap', label: 'Tema gelap', Ikon: Moon },
  { nilai: 'sistem', label: 'Tema sistem', Ikon: Monitor },
]

export function PilihTema({ className = '' }: { className?: string }) {
  const [tema, setTema] = useState<Tema>(bacaTema)
  return (
    <div className={`flex items-center gap-1 rounded-md border p-0.5 ${className}`} role="group" aria-label="Pilih tema">
      {pilihanTema.map(({ nilai, label, Ikon }) => (
        <button
          key={nilai}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={tema === nilai}
          onClick={() => {
            gantiTema(nilai)
            setTema(nilai)
          }}
          className="sentuh inline-flex size-8 items-center justify-center rounded text-muted transition-colors duration-150 ease-out hover:bg-surface-2 aria-pressed:bg-surface-2 aria-pressed:text-accent"
        >
          <Ikon className="size-4" />
        </button>
      ))}
    </div>
  )
}
