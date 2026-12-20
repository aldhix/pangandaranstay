import { Building2 } from 'lucide-react'
import { Link } from 'react-router'

/** Tautan navbar ke /daftar; di HP hanya ikon (nama tetap terbaca lewat aria-label). */
export function TombolDaftar() {
  return (
    <Link
      to="/daftar"
      title="Daftarkan penginapan"
      className="sentuh inline-flex h-8 items-center gap-2 rounded-md border px-2 text-sm transition-colors duration-150 ease-out hover:border-accent sm:px-3"
    >
      <Building2 className="size-4" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">Daftarkan penginapan</span>
    </Link>
  )
}
