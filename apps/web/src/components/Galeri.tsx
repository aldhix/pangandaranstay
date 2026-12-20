import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const tombolIkon =
  'sentuh grid size-8 place-items-center rounded-full bg-surface/90 text-fg shadow-sm backdrop-blur transition-colors duration-150 ease-out hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50'

function Penanda({ i, n, className = '' }: { i: number; n: number; className?: string }) {
  return (
    <span
      data-testid="penanda"
      className={`rounded-full bg-fg/70 px-2.5 py-1 text-xs font-medium tabular-nums text-bg ${className}`}
    >
      {i + 1}/{n}
    </span>
  )
}

function LayarPenuh({ images, nama, awal, onTutup }: { images: string[]; nama: string; awal: number; onTutup: (i: number) => void }) {
  const [i, setI] = useState(awal)
  const tutupRef = useRef<HTMLButtonElement>(null)
  const n = images.length

  useEffect(() => {
    tutupRef.current?.focus()
    const asli = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = asli
    }
  }, [])

  const geser = (arah: number) => setI((x) => Math.min(n - 1, Math.max(0, x + arah)))

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${nama}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onTutup(i)
        else if (e.key === 'ArrowLeft') geser(-1)
        else if (e.key === 'ArrowRight') geser(1)
      }}
      className="fixed inset-0 z-50 flex flex-col bg-fg/95"
    >
      <div className="flex items-center justify-between p-3">
        <Penanda i={i} n={n} />
        <button ref={tutupRef} type="button" onClick={() => onTutup(i)} aria-label="Tutup" title="Tutup" className={tombolIkon}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <img src={images[i]} alt={`${nama}, foto ${i + 1} dari ${n}`} className="max-h-full max-w-full object-contain" />
        {n > 1 && (
          <>
            <button type="button" onClick={() => geser(-1)} disabled={i === 0} aria-label="Foto sebelumnya" title="Foto sebelumnya" className={`${tombolIkon} absolute left-3`}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => geser(1)} disabled={i === n - 1} aria-label="Foto berikutnya" title="Foto berikutnya" className={`${tombolIkon} absolute right-3`}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/** Galeri geser lebar penuh (scroll-snap) + penanda "1/n"; ketuk foto → layar penuh. */
export function Galeri({ images, nama }: { images: string[]; nama: string }) {
  const [i, setI] = useState(0)
  const [penuh, setPenuh] = useState(false)
  const jalurRef = useRef<HTMLUListElement>(null)
  const n = images.length

  if (n === 0) {
    return (
      <div data-testid="gambar-kosong" className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-surface-2 text-muted sm:aspect-[16/9]">
        <ImageOff className="size-8" aria-hidden="true" />
      </div>
    )
  }

  const keIndeks = (x: number) => {
    const j = jalurRef.current
    if (j) j.scrollTo({ left: x * j.clientWidth, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <ul
        ref={jalurRef}
        aria-label="Foto penginapan"
        onScroll={(e) => {
          const j = e.currentTarget
          if (j.clientWidth > 0) setI(Math.min(n - 1, Math.max(0, Math.round(j.scrollLeft / j.clientWidth))))
        }}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl bg-surface-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, k) => (
          <li key={src + k} className="w-full shrink-0 snap-center">
            <button type="button" onClick={() => { setI(k); setPenuh(true) }} aria-label={`Lihat foto ${k + 1} layar penuh`} className="block w-full">
              <img
                src={src}
                alt={`${nama}, foto ${k + 1} dari ${n}`}
                loading={k === 0 ? 'eager' : 'lazy'}
                className="aspect-[4/3] w-full object-cover sm:aspect-[16/9]"
              />
            </button>
          </li>
        ))}
      </ul>
      {n > 1 && <Penanda i={i} n={n} className="absolute bottom-3 right-3" />}
      {n > 1 && (
        <>
          <button type="button" onClick={() => keIndeks(i - 1)} disabled={i === 0} aria-label="Foto sebelumnya" title="Foto sebelumnya" className={`${tombolIkon} absolute left-3 top-1/2 hidden -translate-y-1/2 sm:grid`}>
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => keIndeks(i + 1)} disabled={i === n - 1} aria-label="Foto berikutnya" title="Foto berikutnya" className={`${tombolIkon} absolute right-3 top-1/2 hidden -translate-y-1/2 sm:grid`}>
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </>
      )}
      {penuh && (
        <LayarPenuh
          images={images}
          nama={nama}
          awal={i}
          onTutup={(x) => {
            setPenuh(false)
            setI(x)
            requestAnimationFrame(() => {
              const j = jalurRef.current
              if (j) j.scrollLeft = x * j.clientWidth
            })
          }}
        />
      )}
    </div>
  )
}
