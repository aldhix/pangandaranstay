import type { DrafPengajuan, FotoPengajuan, OpsiKatalog } from '../../types/api.ts'
import { ChipPilih } from './ChipPilih.tsx'
import { AreaIsian, Isian, Kelompok } from './Isian.tsx'
import { PilihIsian } from './PilihIsian.tsx'
import { UnggahFoto } from './UnggahFoto.tsx'
import { MAKS_FOTO_PENGINAPAN } from './foto.ts'
import type { Galat } from './validasi.ts'

export type PropsLangkah = {
  data: DrafPengajuan
  ubah: (p: Partial<DrafPengajuan>) => void
  galat: Galat
  /** Form admin: isian selain nama/kategori/kawasan boleh kosong saat draft. */
  longgar?: boolean
}

export function LangkahKontak({ data, ubah, galat, longgar }: PropsLangkah) {
  return (
    <Kelompok judul="Kontak penanggung jawab">
      <Isian label="Nama penanggung jawab" value={data.namaPj} onChange={(v) => ubah({ namaPj: v })} galat={galat.namaPj} wajib={!longgar} autoComplete="name" maxLength={100} />
      <Isian label="Nomor WhatsApp" type="tel" inputMode="tel" value={data.whatsapp} onChange={(v) => ubah({ whatsapp: v })} galat={galat.whatsapp} wajib={!longgar} bantuan="Admin menghubungi lewat nomor ini." autoComplete="tel" maxLength={20} />
    </Kelompok>
  )
}

export function LangkahPenginapan({ data, ubah, galat, opsi, longgar }: PropsLangkah & { opsi: OpsiKatalog }) {
  return (
    <Kelompok judul="Data penginapan">
      <Isian label="Nama penginapan" value={data.nama} onChange={(v) => ubah({ nama: v })} galat={galat.nama} penuh maxLength={100} />
      <PilihIsian label="Kategori" value={data.kategori} onChange={(v) => ubah({ kategori: v })} opsi={opsi.categories} galat={galat.kategori} />
      <PilihIsian label="Kawasan" value={data.kawasan} onChange={(v) => ubah({ kawasan: v })} opsi={opsi.locations} galat={galat.kawasan} />
      <AreaIsian label="Deskripsi" value={data.deskripsi} onChange={(v) => ubah({ deskripsi: v })} galat={galat.deskripsi} wajib={!longgar} />
    </Kelompok>
  )
}

export function LangkahLokasi({ data, ubah, galat, longgar }: PropsLangkah) {
  return (
    <Kelompok judul="Lokasi">
      <AreaIsian label="Alamat lengkap" value={data.alamat} onChange={(v) => ubah({ alamat: v })} galat={galat.alamat} wajib={!longgar} maxLength={300} />
      <Isian label="Link Google Maps" type="url" inputMode="url" value={data.mapsUrl} onChange={(v) => ubah({ mapsUrl: v })} galat={galat.mapsUrl} wajib={!longgar} bantuan="Buka Google Maps, pilih Bagikan, lalu salin link." penuh placeholder="https://maps.app.goo.gl/…" />
    </Kelompok>
  )
}

export function LangkahFasilitas({ data, ubah, galat, opsi, foto, ubahFoto }: PropsLangkah & { opsi: OpsiKatalog; foto?: FotoPengajuan; ubahFoto?: (f: FotoPengajuan['penginapan']) => void }) {
  return (
    <Kelompok judul={foto ? 'Fasilitas dan foto' : 'Fasilitas penginapan'}>
      <ChipPilih label="Fasilitas penginapan" opsi={opsi.facilities.accommodation} value={data.fasilitas} onChange={(v) => ubah({ fasilitas: v })} />
      {foto && ubahFoto && <UnggahFoto label="Foto penginapan" maks={MAKS_FOTO_PENGINAPAN} foto={foto.penginapan} onChange={ubahFoto} galat={galat.foto} />}
    </Kelompok>
  )
}
