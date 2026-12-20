import { Loader2, Send } from 'lucide-react'
import type { DrafPengajuan, FotoPengajuan, OpsiKatalog } from '../../types/api.ts'
import { formatRupiah } from '../format.ts'
import type { Galat } from './validasi.ts'

function Baris({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-muted">{k}</dt>
      <dd className="min-w-0 break-words">{v || '-'}</dd>
    </div>
  )
}

export function LangkahPeriksa({ data, foto, opsi, galat, ubah }: { data: DrafPengajuan; foto: FotoPengajuan; opsi: OpsiKatalog; galat: Galat; ubah: (p: Partial<DrafPengajuan>) => void }) {
  const nama = (daftar: { id: number; name: string }[], id: string) => daftar.find((d) => String(d.id) === id)?.name ?? ''
  const label = (daftar: { key: string; label: string }[], keys: string[]) => keys.map((k) => daftar.find((d) => d.key === k)?.label ?? k).join(', ')
  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold">Periksa data Anda</h2>
      <dl className="divide-y rounded-lg border px-3">
        <Baris k="Penanggung jawab" v={data.namaPj} />
        <Baris k="WhatsApp" v={data.whatsapp} />
        <Baris k="Penginapan" v={data.nama} />
        <Baris k="Kategori" v={nama(opsi.categories, data.kategori)} />
        <Baris k="Kawasan" v={nama(opsi.locations, data.kawasan)} />
        <Baris k="Alamat" v={data.alamat} />
        <Baris k="Fasilitas" v={label(opsi.facilities.accommodation, data.fasilitas)} />
        <Baris k="Foto" v={`${foto.penginapan.length} foto`} />
      </dl>
      <ul className="space-y-2">
        {data.kamar.map((k) => (
          <li key={k.uid} className="rounded-lg border p-3 text-sm">
            <p className="font-medium">
              {k.nama} <span className="font-normal text-muted">· {k.kapasitas} orang</span>
            </p>
            <p className="text-muted tabular-nums">
              Weekday {formatRupiah(Number(k.weekday))} · Weekend {formatRupiah(Number(k.weekend))} · Libur {formatRupiah(Number(k.holiday))}
            </p>
          </li>
        ))}
      </ul>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={data.setuju} onChange={(e) => ubah({ setuju: e.target.checked })} aria-invalid={Boolean(galat.setuju)} className="sentuh mt-0.5 size-4 accent-accent" />
          <span>Saya setuju kontak dan informasi penginapan ini boleh tampil publik setelah diverifikasi admin.</span>
        </label>
        {galat.setuju && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {galat.setuju}
          </p>
        )}
      </div>

      {/* Placeholder 4a: widget Turnstile asli dipasang di 4c. */}
      <div className="flex h-16 items-center justify-center rounded-md border border-dashed text-xs text-muted" data-testid="turnstile">
        Verifikasi keamanan (Turnstile) akan tampil di sini
      </div>
    </div>
  )
}

export function TombolKirim({ mengirim, galat }: { mengirim: boolean; galat: string | null }) {
  return (
    <div className="flex flex-col items-stretch gap-1 sm:items-end">
      <button
        type="submit"
        disabled={mengirim}
        className="sentuh inline-flex h-9 items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {mengirim ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
        Daftarkan penginapan
      </button>
      {galat && (
        <p role="alert" className="text-xs text-danger">
          {galat}
        </p>
      )}
    </div>
  )
}
