import { useEffect, useId, useRef, type ReactNode } from 'react'

/** Dialog sederhana: Escape/klik latar menutup, fokus masuk ke dialog. */
export function Dialog({ judul, onTutup, children }: { judul: string; onTutup: () => void; children: ReactNode }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sebelum = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => sebelum?.focus()
  }, [])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button type="button" tabIndex={-1} aria-label="Tutup dialog" onClick={onTutup} className="absolute inset-0 bg-fg/30" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        onKeyDown={(e) => e.key === 'Escape' && onTutup()}
        className="relative w-full max-w-md space-y-4 rounded-xl border bg-surface p-4 shadow-lg outline-none"
      >
        <h2 id={id} className="text-base font-semibold">
          {judul}
        </h2>
        {children}
      </div>
    </div>
  )
}
