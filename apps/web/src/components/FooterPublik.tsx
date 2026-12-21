import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import { linkWhatsAppAdmin } from '../kontakAdmin.ts'

/** Footer halaman publik: tautan Tentang + Hubungi admin (WhatsApp, hilang bila nomor kosong). */
export function FooterPublik() {
  const wa = linkWhatsAppAdmin()
  return (
    <footer className="border-t bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 font-semibold">
          <img src="/logo.svg" alt="" width="24" height="24" className="size-6" />
          <span>
            Pangandaran<span className="text-accent">Stay</span>
          </span>
        </span>
        <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/tentang" className="sentuh text-muted transition-colors duration-150 ease-out hover:text-accent">
            Tentang
          </Link>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="sentuh inline-flex items-center gap-1 text-muted transition-colors duration-150 ease-out hover:text-accent">
              <MessageCircle className="size-4" aria-hidden="true" />
              Hubungi admin
            </a>
          )}
          <span className="text-xs text-muted">© {new Date().getFullYear()} PangandaranStay</span>
        </nav>
      </div>
    </footer>
  )
}
