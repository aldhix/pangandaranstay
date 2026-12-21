import { MessageCircle } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { FooterPublik } from '../components/FooterPublik.tsx'
import { PilihTema } from '../components/PilihTema.tsx'
import { TombolDaftar } from '../components/TombolDaftar.tsx'
import { linkWhatsAppAdmin } from '../kontakAdmin.ts'
import { NAMA_SITUS } from '../seo.ts'

const DESKRIPSI = 'PangandaranStay adalah katalog penginapan wisata di Pangandaran. Hubungi pengelola langsung lewat WhatsApp.'

function Bagian({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">{judul}</h2>
      <div className="space-y-2 text-muted">{children}</div>
    </section>
  )
}

export default function Tentang() {
  const wa = linkWhatsAppAdmin()

  useEffect(() => {
    const tag = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const semula = { title: document.title, description: tag?.content }
    document.title = `Tentang · ${NAMA_SITUS}`
    if (tag) tag.content = DESKRIPSI
    return () => {
      document.title = semula.title
      if (tag && semula.description !== undefined) tag.content = semula.description
    }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 text-base font-semibold">
            <img src="/logo.svg" alt="" width="32" height="32" className="size-8" />
            <span>
              Pangandaran<span className="text-accent">Stay</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <TombolDaftar />
            <PilihTema />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <article className="space-y-6 rounded-xl border bg-surface p-4 shadow-sm sm:p-6">
          <header className="space-y-2">
            <h1 className="text-lg font-semibold">Tentang PangandaranStay</h1>
            <p className="text-muted">
              Katalog penginapan wisata di Kabupaten Pangandaran: hotel, villa, homestay, resort, dan lainnya. Cari sesuai kawasan, kebutuhan, dan anggaran, lalu hubungi pengelolanya langsung.
            </p>
          </header>

          <Bagian judul="Bukan tempat pemesanan">
            <p>PangandaranStay tidak menerima pemesanan atau pembayaran. Untuk menanyakan kamar dan tarif, hubungi pengelola lewat tombol WhatsApp di halaman penginapan.</p>
            <p>Tarif yang tampil hanya sebagai informasi. Pastikan tarif dan ketersediaan kamar langsung ke pengelola.</p>
          </Bagian>

          <Bagian judul="Punya penginapan?">
            <p>
              Daftarkan lewat{' '}
              <Link to="/daftar" className="text-accent hover:underline">
                formulir pendaftaran
              </Link>{' '}
              tanpa membuat akun. Admin memeriksa data dan menghubungi Anda lewat WhatsApp sebelum penginapan tampil.
            </p>
            <p>Ingin mengubah data penginapan yang sudah tampil? Kirim pesan ke admin lewat WhatsApp.</p>
          </Bagian>

          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="sentuh inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90 active:opacity-80 sm:w-auto"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Hubungi admin via WhatsApp
            </a>
          )}
        </article>
      </main>

      <FooterPublik />
    </div>
  )
}
