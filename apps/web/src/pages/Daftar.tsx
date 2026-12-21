import { ArrowLeft, CircleCheck, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { GalatServer, GalatValidasi, kirimPengajuan } from '../api/pengajuan.ts'
import { ambilOpsiFilter } from '../api/katalog.ts'
import { FooterPublik } from '../components/FooterPublik.tsx'
import { PilihTema } from '../components/PilihTema.tsx'
import { Skeleton } from '../components/Skeleton.tsx'
import { JUMLAH_LANGKAH, KerangkaWizard } from '../components/wizard/KerangkaWizard.tsx'
import { LangkahFasilitas, LangkahKontak, LangkahLokasi, LangkahPenginapan } from '../components/wizard/Langkah.tsx'
import { LangkahKamar } from '../components/wizard/LangkahKamar.tsx'
import { LangkahPeriksa, TombolKirim } from '../components/wizard/LangkahPeriksa.tsx'
import { kamarBaru, lepasFoto } from '../components/wizard/foto.ts'
import { galatLangkah, type Galat } from '../components/wizard/validasi.ts'
import type { DrafPengajuan, FotoPengajuan, FotoPilihan, KamarDraf, OpsiKatalog } from '../types/api.ts'

export const KUNCI_DRAF = 'daftar-draf'

const awal = (): DrafPengajuan => ({ namaPj: '', whatsapp: '', nama: '', kategori: '', kawasan: '', deskripsi: '', alamat: '', mapsUrl: '', fasilitas: [], kamar: [kamarBaru()], setuju: false })

/** Baca draf dari browser; data rusak diabaikan. Persetujuan tidak ikut diingat. */
function bacaDraf(): { langkah: number; data: DrafPengajuan } {
  try {
    const mentah = JSON.parse(localStorage.getItem(KUNCI_DRAF) ?? 'null') as { langkah?: number; data?: Partial<DrafPengajuan> } | null
    if (!mentah?.data) throw new Error('kosong')
    const d = { ...awal(), ...mentah.data, setuju: false }
    if (!Array.isArray(d.kamar) || d.kamar.length === 0) d.kamar = [kamarBaru()]
    else d.kamar = d.kamar.map((k) => ({ ...kamarBaru(), ...k, fasilitas: Array.isArray(k?.fasilitas) ? k.fasilitas : [] }))
    const l = Number(mentah.langkah)
    return { langkah: Number.isInteger(l) && l >= 1 && l <= JUMLAH_LANGKAH ? l : 1, data: d }
  } catch {
    return { langkah: 1, data: awal() }
  }
}

function Kepala() {
  return (
    <header className="bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 text-base font-semibold">
          <img src="/logo.svg" alt="" width="32" height="32" className="size-8" />
          <span>
            Pangandaran<span className="text-accent">Stay</span>
          </span>
        </Link>
        <PilihTema />
      </div>
    </header>
  )
}

function SkeletonForm() {
  return (
    <div aria-busy="true" aria-label="Memuat formulir" data-testid="skeleton-form" className="space-y-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-1.5 w-full" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
    </div>
  )
}

export default function Daftar() {
  const [mulai] = useState(bacaDraf)
  const [langkah, setLangkah] = useState(mulai.langkah)
  const [data, setData] = useState<DrafPengajuan>(mulai.data)
  const [foto, setFoto] = useState<FotoPengajuan>({ penginapan: [], kamar: {} })
  const [galat, setGalat] = useState<Galat>({})
  const [kamarAktif, setKamarAktif] = useState(mulai.data.kamar[0].uid)
  const [opsi, setOpsi] = useState<OpsiKatalog | null>(null)
  const [opsiGagal, setOpsiGagal] = useState(false)
  const [coba, setCoba] = useState(0)
  const [mengirim, setMengirim] = useState(false)
  const [galatKirim, setGalatKirim] = useState<string | null>(null)
  const [sukses, setSukses] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [resetTurnstile, setResetTurnstile] = useState(0)
  const [galatTurnstile, setGalatTurnstile] = useState<string | null>(null)
  const sedangKirim = useRef(false)
  const fotoRef = useRef(foto)
  useEffect(() => {
    fotoRef.current = foto
  }, [foto])

  useEffect(() => {
    const ctrl = new AbortController()
    setOpsiGagal(false)
    ambilOpsiFilter(ctrl.signal)
      .then(setOpsi)
      .catch(() => {
        if (!ctrl.signal.aborted) setOpsiGagal(true)
      })
    return () => ctrl.abort()
  }, [coba])

  // Draf isian teks (bukan foto) disimpan di browser.
  useEffect(() => {
    if (sukses) return
    localStorage.setItem(KUNCI_DRAF, JSON.stringify({ langkah, data: { ...data, setuju: false } }))
  }, [data, langkah, sukses])

  // Lepas pratinjau foto saat halaman ditutup.
  useEffect(
    () => () => {
      lepasFoto(fotoRef.current.penginapan)
      Object.values(fotoRef.current.kamar).forEach(lepasFoto)
    },
    [],
  )

  const bersihkan = (...kunci: string[]) => {
    setGalatKirim(null)
    setGalat((g) => (kunci.some((k) => k in g) ? Object.fromEntries(Object.entries(g).filter(([k]) => !kunci.includes(k))) : g))
  }
  const ubah = useCallback((p: Partial<DrafPengajuan>) => {
    setData((d) => ({ ...d, ...p }))
    setGalatKirim(null)
    setGalat((g) => Object.fromEntries(Object.entries(g).filter(([k]) => !(k in p))))
  }, [])
  const ubahKamar = (kamar: KamarDraf[]) => {
    const lama = new Map(data.kamar.map((k) => [k.uid, k]))
    const hapus: string[] = []
    for (const k of kamar) {
      const l = lama.get(k.uid)
      if (!l) continue
      for (const f of ['nama', 'kapasitas', 'weekday', 'weekend', 'holiday'] as const) if (l[f] !== k[f]) hapus.push(`kamar.${k.uid}.${f}`)
    }
    bersihkan(...hapus)
    setData((d) => ({ ...d, kamar }))
  }
  const ubahFotoPenginapan = (f: FotoPilihan[]) => {
    bersihkan('foto')
    setFoto((x) => ({ ...x, penginapan: f }))
  }
  const ubahFotoKamar = (uid: string, f: FotoPilihan[]) => setFoto((x) => ({ ...x, kamar: { ...x.kamar, [uid]: f } }))
  const hapusFotoKamar = (uid: string) => {
    lepasFoto(foto.kamar[uid] ?? [])
    setFoto((x) => ({ ...x, kamar: Object.fromEntries(Object.entries(x.kamar).filter(([k]) => k !== uid)) }))
  }

  const pindah = (ke: number) => {
    setGalat({})
    setGalatKirim(null)
    setLangkah(ke)
    window.scrollTo?.({ top: 0 })
  }

  const kirim = async () => {
    // Periksa ulang semua langkah (foto tidak ikut tersimpan di browser).
    for (let l = 1; l <= JUMLAH_LANGKAH; l++) {
      const g = galatLangkah(l, data, foto)
      if (Object.keys(g).length > 0) {
        setLangkah(l)
        setGalat(g)
        return
      }
    }
    if (sedangKirim.current) return
    if (!token) {
      setGalatKirim(galatTurnstile ?? 'Selesaikan verifikasi keamanan dulu, lalu kirim lagi.')
      return
    }
    sedangKirim.current = true
    setMengirim(true)
    setGalatKirim(null)
    try {
      await kirimPengajuan(data, foto, token)
      localStorage.removeItem(KUNCI_DRAF)
      setSukses(true)
    } catch (e) {
      // Token Turnstile sekali pakai: setelah gagal, minta token baru.
      setResetTurnstile((n) => n + 1)
      if (e instanceof GalatValidasi) {
        const pesan = Object.values(e.errors).flat()[0] ?? e.message
        setGalatKirim('turnstile_token' in e.errors ? pesan : `Data ditolak: ${pesan}`)
      } else if (e instanceof GalatServer && e.status === 429) setGalatKirim(e.message)
      else if (e instanceof GalatServer && e.status === 413) setGalatKirim('Ukuran total foto terlalu besar. Kurangi jumlah foto atau pakai foto yang lebih kecil.')
      else setGalatKirim('Pengajuan gagal dikirim. Isian Anda aman, silakan coba lagi.')
    } finally {
      sedangKirim.current = false
      setMengirim(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!opsi) return
    const g = galatLangkah(langkah, data, foto)
    if (Object.keys(g).length > 0) {
      setGalat(g)
      if (langkah === 5) {
        const uid = data.kamar.find((k) => Object.keys(g).some((key) => key.startsWith(`kamar.${k.uid}.`)))?.uid
        if (uid) setKamarAktif(uid)
      }
      return
    }
    if (langkah < JUMLAH_LANGKAH) pindah(langkah + 1)
    else void kirim()
  }

  if (sukses) {
    return (
      <div className="flex min-h-dvh flex-col">
        <Kepala />
        <main className="mx-auto w-full max-w-xl flex-1 space-y-4 px-4 py-12 text-center">
          <CircleCheck className="mx-auto size-10 text-success" aria-hidden="true" />
          <h1 className="text-lg font-semibold">Pengajuan terkirim</h1>
          <p className="text-muted">Admin akan menghubungi lewat WhatsApp.</p>
          <Link to="/" className="sentuh inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 hover:opacity-90">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke katalog
          </Link>
        </main>
        <FooterPublik />
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Kepala />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <h1 className="mb-4 text-lg font-semibold">Daftarkan penginapan</h1>
        {opsiGagal ? (
          <div role="alert" className="space-y-3 rounded-lg border p-4">
            <p className="flex items-center gap-2 text-danger">
              <TriangleAlert className="size-4" aria-hidden="true" />
              Pilihan formulir gagal dimuat.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setCoba((c) => c + 1)} className="sentuh h-9 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg">
                Coba lagi
              </button>
              <Link to="/" className="sentuh inline-flex h-9 items-center rounded-md border px-4 text-sm">
                Kembali
              </Link>
            </div>
          </div>
        ) : !opsi ? (
          <SkeletonForm />
        ) : (
          <KerangkaWizard langkah={langkah} onKembali={() => pindah(langkah - 1)} onKirim={onSubmit} aksiAkhir={<TombolKirim mengirim={mengirim} galat={galatKirim} />}>
            {langkah === 1 && <LangkahKontak data={data} ubah={ubah} galat={galat} />}
            {langkah === 2 && <LangkahPenginapan data={data} ubah={ubah} galat={galat} opsi={opsi} />}
            {langkah === 3 && <LangkahLokasi data={data} ubah={ubah} galat={galat} />}
            {langkah === 4 && <LangkahFasilitas data={data} ubah={ubah} galat={galat} opsi={opsi} foto={foto} ubahFoto={ubahFotoPenginapan} />}
            {langkah === 5 && (
              <LangkahKamar kamar={data.kamar} ubahKamar={ubahKamar} fotoKamar={foto.kamar} ubahFotoKamar={ubahFotoKamar} hapusFotoKamar={hapusFotoKamar} opsi={opsi} galat={galat} aktif={kamarAktif} setAktif={setKamarAktif} />
            )}
            {langkah === 6 && <LangkahPeriksa data={data} foto={foto} opsi={opsi} galat={galat} ubah={ubah} resetTurnstile={resetTurnstile} onToken={setToken} onGalatTurnstile={setGalatTurnstile} />}
          </KerangkaWizard>
        )}
      </main>
      <FooterPublik />
    </div>
  )
}
