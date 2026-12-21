import { MapPin, MessageCircle } from 'lucide-react'

export function linkWhatsApp(nomor: string, nama: string): string {
  const pesan = `Halo, saya lihat ${nama} di PangandaranStay. Mau tanya tarif dan ketersediaan kamar.`
  return `https://wa.me/${nomor.replace(/\D/g, '')}?text=${encodeURIComponent(pesan)}`
}

/** WhatsApp (utama, ikon + teks) dan Maps (ikon saja, tooltip + aria-label). */
export function adaKontak(nomor: string | null, mapsUrl: string | null): boolean {
  return Boolean(nomor?.replace(/\D/g, '')) || mapsAman(mapsUrl)
}

/** Hanya URL https yang dipasang sebagai tautan Maps. */
export function mapsAman(url: string | null): url is string {
  return Boolean(url && /^https:\/\//i.test(url))
}

export function TombolKontak({ nama, nomor, mapsUrl, className = '' }: { nama: string; nomor: string | null; mapsUrl: string | null; className?: string }) {
  if (!adaKontak(nomor, mapsUrl)) return null
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {nomor?.replace(/\D/g, '') && (
      <a
        href={linkWhatsApp(nomor, nama)}
        target="_blank"
        rel="noopener noreferrer"
        className="sentuh inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90 active:opacity-80"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        WhatsApp
      </a>
      )}
      {mapsAman(mapsUrl) && (
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Buka di Maps"
        title="Buka di Maps"
        className="sentuh inline-grid size-9 shrink-0 place-items-center rounded-md border bg-surface transition-colors duration-150 ease-out hover:bg-surface-2"
      >
        <MapPin className="size-4" aria-hidden="true" />
      </a>
      )}
    </div>
  )
}
