import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { Pilihan } from '../../types/api.ts'
import { kelasIsian, Medan } from './Isian.tsx'

const BATAS_CARI = 10

/** Daftar pilih form. <= 10 pilihan: select asli; lebih: kotak cari + daftar. */
export function PilihIsian({ label, value, onChange, opsi, galat }: { label: string; value: string; onChange: (v: string) => void; opsi: Pilihan[]; galat?: string }) {
  const [q, setQ] = useState('')
  const idDaftar = useId()
  const cari = opsi.length > BATAS_CARI
  const terpilih = opsi.find((o) => String(o.id) === value)
  const tampil = opsi.filter((o) => o.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Medan label={label} galat={galat} wajib>
      {({ id, deskripsiId, invalid }) =>
        !cari ? (
          <div className="relative">
            <select
              id={id}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={invalid}
              aria-describedby={deskripsiId}
              className={`${kelasIsian} h-9 cursor-pointer appearance-none pr-9`}
            >
              <option value="">Pilih…</option>
              {opsi.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          </div>
        ) : (
          <div>
            <input
              id={id}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={terpilih ? `${terpilih.name} (ketik untuk ganti)` : 'Cari…'}
              aria-invalid={invalid}
              aria-describedby={deskripsiId}
              aria-controls={idDaftar}
              className={`${kelasIsian} h-9`}
            />
            <ul id={idDaftar} role="listbox" aria-label={label} className="mt-1 max-h-40 overflow-y-auto rounded-md border bg-surface">
              {tampil.map((o) => (
                <li key={o.id} role="option" aria-selected={String(o.id) === value}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(String(o.id))
                      setQ('')
                    }}
                    className={`sentuh flex h-9 w-full items-center px-3 text-left text-sm transition-colors duration-150 hover:bg-surface-2 ${String(o.id) === value ? 'font-medium text-accent' : ''}`}
                  >
                    {o.name}
                  </button>
                </li>
              ))}
              {tampil.length === 0 && <li className="px-3 py-2 text-xs text-muted">Tidak ditemukan</li>}
            </ul>
          </div>
        )
      }
    </Medan>
  )
}
