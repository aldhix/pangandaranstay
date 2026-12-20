import { CircleCheck, CircleX, Loader2, Monitor, Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cekHealth } from './api/health.ts'
import { bacaTema, gantiTema, type Tema } from './tema.ts'

type StatusApi = 'memuat' | 'ok' | 'gagal'

const pilihanTema: { nilai: Tema; label: string; Ikon: typeof Sun }[] = [
  { nilai: 'terang', label: 'Tema terang', Ikon: Sun },
  { nilai: 'gelap', label: 'Tema gelap', Ikon: Moon },
  { nilai: 'sistem', label: 'Tema sistem', Ikon: Monitor },
]

function PilihTema() {
  const [tema, setTema] = useState<Tema>(bacaTema)
  return (
    <div className="flex items-center gap-1 rounded-md border p-0.5" role="group" aria-label="Pilih tema">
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

export default function App() {
  const [status, setStatus] = useState<StatusApi>('memuat')

  useEffect(() => {
    const ctrl = new AbortController()
    cekHealth(ctrl.signal)
      .then(() => setStatus('ok'))
      .catch(() => {
        if (!ctrl.signal.aborted) setStatus('gagal')
      })
    return () => ctrl.abort()
  }, [])

  return (
    <div className="min-h-dvh">
      <header className="border-b bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <span className="text-base font-semibold">
            Pangandaran<span className="text-accent">Stay</span>
          </span>
          <PilihTema />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="rounded-lg border bg-surface p-4">
          <h1 className="text-base font-semibold">Temukan penginapan terbaik untuk liburanmu.</h1>
          <p className="mt-1 text-xs text-muted">Kerangka aplikasi (F00). Katalog dibuat di F01.</p>
          <p className="mt-4 flex items-center gap-2" role="status">
            {status === 'memuat' && (
              <>
                <Loader2 className="size-4 animate-spin text-muted" /> Memeriksa API…
              </>
            )}
            {status === 'ok' && (
              <>
                <CircleCheck className="size-4 text-success" /> API terhubung
              </>
            )}
            {status === 'gagal' && (
              <>
                <CircleX className="size-4 text-danger" /> API tidak terhubung
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  )
}
