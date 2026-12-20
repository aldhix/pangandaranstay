import { ImagePlus, X } from 'lucide-react'
import { useId, useState } from 'react'
import type { FotoPilihan } from '../../types/api.ts'
import { lepasFoto, saring } from './foto.ts'

/** Pilih foto: pratinjau, hapus, urutan pertama = foto utama. */
export function UnggahFoto({ label, maks, foto, onChange, galat, opsional = false }: { label: string; maks: number; foto: FotoPilihan[]; onChange: (f: FotoPilihan[]) => void; galat?: string; opsional?: boolean }) {
  const id = useId()
  const [pesan, setPesan] = useState<string | null>(null)
  const tampilGalat = pesan ?? galat

  const tambah = (berkas: FileList | null) => {
    if (!berkas) return
    const { baru, galat: g } = saring(Array.from(berkas), foto.length, maks)
    setPesan(g)
    if (baru.length) onChange([...foto, ...baru])
  }
  const hapus = (uid: string) => {
    const x = foto.find((f) => f.uid === uid)
    if (x) lepasFoto([x])
    setPesan(null)
    onChange(foto.filter((f) => f.uid !== uid))
  }

  return (
    <div className="md:col-span-2">
      <p className="mb-1 text-xs font-medium">
        {label}
        <span className="ml-1 font-normal text-muted">{opsional ? `(opsional, maks. ${maks})` : `(maks. ${maks}, foto pertama jadi foto utama)`}</span>
      </p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {foto.map((f, i) => (
          <li key={f.uid} className="relative aspect-[4/3] overflow-hidden rounded-md border bg-surface-2">
            <img src={f.url} alt={`Foto ${i + 1}`} className="size-full object-cover" />
            {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-surface/90 px-1.5 text-xs">Utama</span>}
            <button
              type="button"
              onClick={() => hapus(f.uid)}
              title={`Hapus foto ${i + 1}`}
              aria-label={`Hapus foto ${i + 1}`}
              className="sentuh absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-surface/90 transition-colors duration-150 hover:bg-surface-2"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
        {foto.length < maks && (
          <li className="aspect-[4/3]">
            <label
              htmlFor={id}
              className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs text-muted transition-colors duration-150 hover:border-accent hover:text-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              Tambah foto
              <input
                id={id}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                aria-label={`Tambah ${label.toLowerCase()}`}
                className="sr-only"
                onChange={(e) => {
                  tambah(e.target.files)
                  e.target.value = ''
                }}
              />
            </label>
          </li>
        )}
      </ul>
      {tampilGalat && (
        <p role="alert" className="mt-1 text-xs text-danger">
          {tampilGalat}
        </p>
      )}
    </div>
  )
}
