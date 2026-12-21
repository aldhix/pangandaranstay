import { RotateCw, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ambilPenginapanUbah, GalatAksi, GalatForm, GalatSesi, simpanPenginapan } from '../../api/admin.ts'
import { ambilOpsiFilter } from '../../api/katalog.ts'
import { Skeleton } from '../../components/Skeleton.tsx'
import { KerangkaWizard } from '../../components/wizard/KerangkaWizard.tsx'
import { LangkahFasilitas, LangkahKontak, LangkahLokasi, LangkahPenginapan } from '../../components/wizard/Langkah.tsx'
import { LangkahKamar } from '../../components/wizard/LangkahKamar.tsx'
import { LangkahPeriksa, TombolKirim } from '../../components/wizard/LangkahPeriksa.tsx'
import { kamarBaru } from '../../components/wizard/foto.ts'
import { galatLangkahAdmin, type Galat } from '../../components/wizard/validasi.ts'
import type { DrafPengajuan, KamarDraf, OpsiKatalog } from '../../types/api.ts'

const NAMA_LANGKAH = ['Info dasar', 'Lokasi & kontak', 'Fasilitas', 'Tipe kamar', 'Periksa & simpan']
const JUMLAH = NAMA_LANGKAH.length

/** Langkah pertama yang berisi isian bergalat (agar pesannya terlihat). */
function langkahGalat(g: Galat, d: DrafPengajuan): number | null {
  const kunci = Object.keys(g)
  const di = (...nama: string[]) => kunci.some((k) => nama.includes(k))
  if (di('nama', 'kategori', 'kawasan', 'deskripsi')) return 1
  if (di('alamat', 'mapsUrl', 'namaPj', 'whatsapp')) return 2
  if (di('fasilitas')) return 3
  if (kunci.some((k) => d.kamar.some((m) => k.startsWith(`kamar.${m.uid}.`)))) return 4
  return null
}

const awal = (): DrafPengajuan => ({ namaPj: '', whatsapp: '', nama: '', kategori: '', kawasan: '', deskripsi: '', alamat: '', mapsUrl: '', fasilitas: [], kamar: [kamarBaru()], setuju: false })

function SkeletonForm() {
  return (
    <div aria-busy="true" aria-label="Memuat formulir" data-testid="skeleton-form" className="space-y-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-1.5 w-full" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
    </div>
  )
}

function KotakGalat({ pesan, ulang, kembaliKe }: { pesan: string; ulang?: () => void; kembaliKe: string }) {
  return (
    <div role="alert" className="space-y-3 rounded-xl border bg-surface p-4">
      <p className="flex items-center gap-2 text-sm text-danger">
        <TriangleAlert className="size-4" aria-hidden="true" />
        {pesan}
      </p>
      <div className="flex gap-2">
        {ulang && (
          <button type="button" onClick={ulang} className="sentuh inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg">
            <RotateCw className="size-4" aria-hidden="true" /> Coba lagi
          </button>
        )}
        <Link to={kembaliKe} className="sentuh inline-flex h-9 items-center rounded-md border px-4 text-sm">
          Kembali
        </Link>
      </div>
    </div>
  )
}

/** Wizard tambah (`/admin/penginapan/baru`) dan ubah (`/:id/ubah`) penginapan. Tanpa foto (F12) dan tanpa Turnstile. */
export default function FormPenginapan() {
  const { id } = useParams()
  const nomor = id === undefined ? null : Number(id)
  const ubahMode = nomor !== null
  const navigate = useNavigate()
  const kembaliKe = nomor === null ? '/admin/penginapan' : `/admin/penginapan/${nomor}`

  const [langkah, setLangkah] = useState(1)
  const [data, setData] = useState<DrafPengajuan | null>(ubahMode ? null : awal)
  const [galat, setGalat] = useState<Galat>({})
  const [kamarAktif, setKamarAktif] = useState(() => (data ? data.kamar[0].uid : ''))
  const [opsi, setOpsi] = useState<OpsiKatalog | null>(null)
  const [gagalMuat, setGagalMuat] = useState<string | null>(null)
  const [coba, setCoba] = useState(0)
  const [mengirim, setMengirim] = useState(false)
  const [galatKirim, setGalatKirim] = useState<string | null>(null)
  const [berubah, setBerubah] = useState(false)
  const sedangKirim = useRef(false)
  const urut = useRef(0)

  useEffect(() => {
    let batal = false
    const ctrl = new AbortController()
    setGagalMuat(null)
    const muatData = nomor === null ? Promise.resolve(null) : ambilPenginapanUbah(nomor, ctrl.signal)
    Promise.all([ambilOpsiFilter(ctrl.signal), muatData])
      .then(([o, u]) => {
        if (batal) return
        setOpsi(o)
        if (u) {
          setData(u.data)
          setKamarAktif(u.data.kamar[0]?.uid ?? '')
        }
      })
      .catch((e: unknown) => {
        if (batal) return
        if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
        else if (e instanceof GalatAksi && e.status === 404) setGagalMuat('Penginapan tidak ditemukan.')
        else setGagalMuat('Formulir gagal dimuat.')
      })
    return () => {
      batal = true
      ctrl.abort()
    }
  }, [nomor, coba, navigate])

  // Isian belum disimpan: peringatan bila tab ditutup. Listener dilepas saat halaman ditutup.
  useEffect(() => {
    if (!berubah) return
    const jaga = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', jaga)
    return () => window.removeEventListener('beforeunload', jaga)
  }, [berubah])

  const ubah = useCallback((p: Partial<DrafPengajuan>) => {
    setBerubah(true)
    setData((d) => (d ? { ...d, ...p } : d))
    setGalatKirim(null)
    setGalat((g) => Object.fromEntries(Object.entries(g).filter(([k]) => !(k in p))))
  }, [])
  const ubahKamar = (kamar: KamarDraf[]) => {
    setBerubah(true)
    setGalatKirim(null)
    setGalat({}) // galat kamar dihitung ulang saat Lanjut/Simpan
    setData((d) => (d ? { ...d, kamar } : d))
  }

  const pindah = (ke: number) => {
    setGalat({})
    setGalatKirim(null)
    setLangkah(ke)
    window.scrollTo?.({ top: 0 })
  }

  const fokusKamarBermasalah = (g: Galat, d: DrafPengajuan) => {
    const uid = d.kamar.find((k) => Object.keys(g).some((key) => key.startsWith(`kamar.${k.uid}.`)))?.uid
    if (uid) setKamarAktif(uid)
  }

  const simpan = async (d: DrafPengajuan) => {
    // Periksa ulang semua langkah (mode ubah: langkah bisa dilewati).
    for (let l = 1; l < JUMLAH; l++) {
      const g = galatLangkahAdmin(l, d)
      if (Object.keys(g).length > 0) {
        setLangkah(l)
        setGalat(g)
        fokusKamarBermasalah(g, d)
        return
      }
    }
    if (sedangKirim.current) return
    sedangKirim.current = true
    const saya = ++urut.current
    setMengirim(true)
    setGalatKirim(null)
    try {
      const hasil = await simpanPenginapan(nomor, d)
      if (saya !== urut.current) return
      setBerubah(false)
      navigate(`/admin/penginapan/${hasil.id}`)
    } catch (e) {
      if (saya !== urut.current) return
      if (e instanceof GalatSesi) navigate('/admin/login', { replace: true })
      else if (e instanceof GalatForm) {
        setGalatKirim(e.message)
        setGalat(e.galat)
        const l = langkahGalat(e.galat, d)
        if (l) setLangkah(l)
        fokusKamarBermasalah(e.galat, d)
      } else setGalatKirim(e instanceof GalatAksi ? e.message : 'Gagal menyimpan. Isian Anda aman, silakan coba lagi.')
    } finally {
      sedangKirim.current = false
      if (saya === urut.current) setMengirim(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!data || !opsi) return
    if (langkah === JUMLAH) {
      void simpan(data)
      return
    }
    const g = galatLangkahAdmin(langkah, data)
    if (Object.keys(g).length > 0) {
      setGalat(g)
      fokusKamarBermasalah(g, data)
      return
    }
    pindah(langkah + 1)
  }

  const judul = ubahMode ? 'Ubah penginapan' : 'Tambah penginapan'

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">{judul}</h1>
      {gagalMuat ? (
        <KotakGalat pesan={gagalMuat} ulang={gagalMuat.includes('gagal') ? () => setCoba((c) => c + 1) : undefined} kembaliKe={kembaliKe} />
      ) : !data || !opsi ? (
        <SkeletonForm />
      ) : (
        <KerangkaWizard
          langkah={langkah}
          jumlah={JUMLAH}
          batalKe={kembaliKe}
          namaLangkah={ubahMode ? NAMA_LANGKAH : undefined}
          onPilih={pindah}
          onKembali={() => pindah(langkah - 1)}
          onKirim={onSubmit}
          aksiAkhir={<TombolKirim mengirim={mengirim} galat={galatKirim} label="Simpan" />}
        >
          {langkah === 1 && <LangkahPenginapan data={data} ubah={ubah} galat={galat} longgar opsi={opsi} />}
          {langkah === 2 && (
            <div className="space-y-6">
              <LangkahLokasi data={data} ubah={ubah} galat={galat} longgar />
              <LangkahKontak data={data} ubah={ubah} galat={galat} longgar />
            </div>
          )}
          {langkah === 3 && <LangkahFasilitas data={data} ubah={ubah} galat={galat} opsi={opsi} />}
          {langkah === 4 && <LangkahKamar kamar={data.kamar} ubahKamar={ubahKamar} opsi={opsi} galat={galat} aktif={kamarAktif} setAktif={setKamarAktif} />}
          {langkah === 5 && <LangkahPeriksa data={data} opsi={opsi} galat={galat} />}
        </KerangkaWizard>
      )}
    </div>
  )
}
