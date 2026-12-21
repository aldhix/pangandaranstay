import { useId, type ReactNode } from 'react'

export const kelasIsian =
  'w-full rounded-md border bg-surface px-3 text-sm transition-colors duration-150 ease-out placeholder:text-muted hover:border-accent focus-visible:outline-accent aria-[invalid=true]:border-danger'

type Dasar = { label: string; galat?: string; bantuan?: string; wajib?: boolean; penuh?: boolean; children: (p: { id: string; deskripsiId: string | undefined; invalid: boolean }) => ReactNode }

/** Pembungkus isian baku: label di atas, bantuan, pesan galat di bawah isian. */
export function Medan({ label, galat, bantuan, wajib, penuh, children }: Dasar) {
  const id = useId()
  const idPesan = `${id}-pesan`
  const ada = Boolean(galat || bantuan)
  return (
    <div className={penuh ? 'md:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium">
        {label}
        {!wajib && <span className="ml-1 font-normal text-muted">(opsional)</span>}
      </label>
      {children({ id, deskripsiId: ada ? idPesan : undefined, invalid: Boolean(galat) })}
      {ada && (
        <p id={idPesan} role={galat ? 'alert' : undefined} className={`mt-1 text-xs ${galat ? 'text-danger' : 'text-muted'}`}>
          {galat ?? bantuan}
        </p>
      )}
    </div>
  )
}

type PropsIsian = {
  label: string
  value: string
  onChange: (v: string) => void
  galat?: string
  bantuan?: string
  wajib?: boolean
  penuh?: boolean
  type?: 'text' | 'tel' | 'url' | 'number' | 'email' | 'password'
  inputMode?: 'text' | 'numeric' | 'tel' | 'url' | 'email'
  placeholder?: string
  maxLength?: number
  autoComplete?: string
}

export function Isian({ label, value, onChange, galat, bantuan, wajib = true, penuh, type = 'text', inputMode, placeholder, maxLength, autoComplete }: PropsIsian) {
  return (
    <Medan label={label} galat={galat} bantuan={bantuan} wajib={wajib} penuh={penuh}>
      {({ id, deskripsiId, invalid }) => (
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={autoComplete}
          aria-invalid={invalid}
          aria-describedby={deskripsiId}
          className={`${kelasIsian} h-9`}
        />
      )}
    </Medan>
  )
}

export function AreaIsian({ label, value, onChange, galat, bantuan, wajib = false, maxLength = 1000 }: Omit<PropsIsian, 'type' | 'inputMode' | 'penuh'>) {
  return (
    <Medan label={label} galat={galat} bantuan={bantuan} wajib={wajib} penuh>
      {({ id, deskripsiId, invalid }) => (
        <textarea
          id={id}
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          aria-invalid={invalid}
          aria-describedby={deskripsiId}
          className={`${kelasIsian} resize-y py-2`}
        />
      )}
    </Medan>
  )
}

/** Satu langkah = satu kelompok: judul kecil + grid 1 kolom (HP) / 2 kolom (laptop). */
export function Kelompok({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-base font-semibold">{judul}</legend>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
    </fieldset>
  )
}
