import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FotoPilihan, KamarDraf, OpsiKatalog } from '../../types/api.ts'
import { ChipPilih } from './ChipPilih.tsx'
import { Isian, Kelompok } from './Isian.tsx'
import { UnggahFoto } from './UnggahFoto.tsx'
import { MAKS_FOTO_KAMAR, MAKS_KAMAR, kamarBaru } from './foto.ts'
import type { Galat } from './validasi.ts'

type Props = {
  kamar: KamarDraf[]
  ubahKamar: (k: KamarDraf[]) => void
  /** Foto kamar opsional: tanpa ketiganya, bagian foto tidak tampil (form admin, foto = F12). */
  fotoKamar?: Record<string, FotoPilihan[]>
  ubahFotoKamar?: (uid: string, f: FotoPilihan[]) => void
  hapusFotoKamar?: (uid: string) => void
  opsi: OpsiKatalog
  galat: Galat
  aktif: string
  setAktif: (uid: string) => void
}

/** Satu tipe kamar tampil per layar (5 isian), tipe lain lewat tab. */
export function LangkahKamar({ kamar, ubahKamar, fotoKamar, ubahFotoKamar, hapusFotoKamar, opsi, galat, aktif, setAktif }: Props) {
  const [lainnya, setLainnya] = useState(false)
  const idx = Math.max(0, kamar.findIndex((k) => k.uid === aktif))
  const k = kamar[idx]
  const g = (f: string) => galat[`kamar.${k.uid}.${f}`]
  const ubah = (p: Partial<KamarDraf>) => ubahKamar(kamar.map((x) => (x.uid === k.uid ? { ...x, ...p } : x)))
  const adaGalat = (uid: string) => Object.keys(galat).some((key) => key.startsWith(`kamar.${uid}.`))

  const tambah = () => {
    const baru = kamarBaru()
    ubahKamar([...kamar, baru])
    setAktif(baru.uid)
  }
  const hapus = () => {
    hapusFotoKamar?.(k.uid)
    const sisa = kamar.filter((x) => x.uid !== k.uid)
    ubahKamar(sisa)
    setAktif(sisa[Math.max(0, idx - 1)].uid)
  }

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Tipe kamar" className="flex flex-wrap items-center gap-2">
        {kamar.map((x, i) => (
          <button
            key={x.uid}
            type="button"
            role="tab"
            aria-selected={x.uid === k.uid}
            onClick={() => setAktif(x.uid)}
            className={`sentuh h-8 rounded-full border px-3 text-sm transition-colors duration-150 ease-out ${x.uid === k.uid ? 'border-accent bg-accent text-accent-fg' : 'bg-surface hover:border-accent'} ${adaGalat(x.uid) ? 'border-danger' : ''}`}
          >
            Kamar {i + 1}
            {adaGalat(x.uid) && <span className="sr-only"> (ada isian yang perlu diperbaiki)</span>}
          </button>
        ))}
        {kamar.length < MAKS_KAMAR && (
          <button type="button" onClick={tambah} className="sentuh inline-flex h-8 items-center gap-1 rounded-full border border-dashed px-3 text-sm text-muted transition-colors duration-150 hover:border-accent hover:text-accent">
            <Plus className="size-4" aria-hidden="true" />
            Tambah tipe kamar
          </button>
        )}
      </div>

      <Kelompok judul={`Tipe kamar ${idx + 1} dari ${kamar.length}`}>
        <Isian label="Nama tipe kamar" value={k.nama} onChange={(v) => ubah({ nama: v })} galat={g('nama')} placeholder="Mis. Deluxe" maxLength={100} />
        <Isian label="Kapasitas (orang)" type="number" inputMode="numeric" value={k.kapasitas} onChange={(v) => ubah({ kapasitas: v })} galat={g('kapasitas')} />
        <Isian label="Tarif weekday (Rp/malam)" type="number" inputMode="numeric" value={k.weekday} onChange={(v) => ubah({ weekday: v })} galat={g('weekday')} />
        <Isian label="Tarif weekend (Rp/malam)" type="number" inputMode="numeric" value={k.weekend} onChange={(v) => ubah({ weekend: v })} galat={g('weekend')} />
        <Isian label="Tarif libur (Rp/malam)" type="number" inputMode="numeric" value={k.holiday} onChange={(v) => ubah({ holiday: v })} galat={g('holiday')} />
      </Kelompok>

      <details open={lainnya} onToggle={(e) => setLainnya(e.currentTarget.open)} className="rounded-md border">
        <summary className="sentuh flex h-9 cursor-pointer items-center px-3 text-sm font-medium">Lainnya ({fotoKamar ? 'fasilitas dan foto kamar' : 'fasilitas kamar'})</summary>
        <div className="grid grid-cols-1 gap-4 border-t p-3 md:grid-cols-2">
          <ChipPilih label="Fasilitas kamar" opsi={opsi.facilities.room} value={k.fasilitas} onChange={(v) => ubah({ fasilitas: v })} />
          {fotoKamar && ubahFotoKamar && <UnggahFoto label="Foto kamar" maks={MAKS_FOTO_KAMAR} opsional foto={fotoKamar[k.uid] ?? []} onChange={(f) => ubahFotoKamar(k.uid, f)} />}
        </div>
      </details>

      {kamar.length > 1 && (
        <button type="button" onClick={hapus} className="sentuh inline-flex h-8 items-center gap-2 rounded-md px-2 text-sm text-danger transition-colors duration-150 hover:bg-surface-2">
          <Trash2 className="size-4" aria-hidden="true" />
          Hapus tipe kamar {idx + 1}
        </button>
      )}
    </div>
  )
}
