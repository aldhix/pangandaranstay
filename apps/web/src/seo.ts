// Meta SEO halaman detail. Dipakai React (Detail.tsx) dan Pages Function (functions/), jadi tanpa DOM/env.
import { formatRupiah } from './components/format.ts'
import type { DetailPenginapan } from './types/api.ts'

export const NAMA_SITUS = 'PangandaranStay'
const MAKS_DESKRIPSI = 160

export type MetaHalaman = { title: string; description: string; image: string; url: string }

function potong(teks: string, maks: number): string {
  if (teks.length <= maks) return teks
  const awal = teks.slice(0, maks - 1)
  const spasi = awal.lastIndexOf(' ')
  return `${(spasi > 0 ? awal.slice(0, spasi) : awal).replace(/[\s.,;:·-]+$/, '')}…`
}

export function metaDetail(d: DetailPenginapan, asal: string): MetaHalaman {
  let depan = `${d.category.name} di ${d.location.name}`
  if (d.room_types.length > 0) depan += ` · mulai ${formatRupiah(d.price_from)}/malam`
  const isi = (d.description ?? '').replace(/\s+/g, ' ').trim()
  const description = isi ? potong(`${depan}. ${isi}`, MAKS_DESKRIPSI) : potong(depan, MAKS_DESKRIPSI)
  return {
    title: `${d.name} · ${NAMA_SITUS}`,
    description,
    image: d.images[0] ?? `${asal}/apple-touch-icon.png`,
    url: `${asal}/penginapan/${encodeURIComponent(d.slug)}`,
  }
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Ganti <title> + meta description di index.html, tambah og:* + canonical sebelum </head>.
export function sisipMeta(html: string, m: MetaHalaman): string {
  const e = { title: escapeHtml(m.title), description: escapeHtml(m.description), image: escapeHtml(m.image), url: escapeHtml(m.url) }
  const tambahan = [
    `<meta name="description" content="${e.description}" />`,
    `<link rel="canonical" href="${e.url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${NAMA_SITUS}" />`,
    `<meta property="og:title" content="${e.title}" />`,
    `<meta property="og:description" content="${e.description}" />`,
    `<meta property="og:image" content="${e.image}" />`,
    `<meta property="og:url" content="${e.url}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n    ')
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${e.title}</title>`)
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace('</head>', () => `    ${tambahan}\n  </head>`)
}

// Pages Function: satu pintu membaca env (context.env.VITE_API_URL, sama dengan variabel build web).
export const apiBaseDari = (apiUrl: string | undefined, asal: string) =>
  `${(apiUrl ?? '').replace(/\/+$/, '') || asal}/api`

export type ItemSitemap = { slug: string; updated_at: string | null }

export function buatSitemap(asal: string, items: ItemSitemap[]): string {
  const url = (loc: string, lastmod?: string | null) =>
    `  <url><loc>${escapeHtml(loc)}</loc>${lastmod ? `<lastmod>${escapeHtml(lastmod)}</lastmod>` : ''}</url>`
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    url(`${asal}/`),
    ...items.map((i) => url(`${asal}/penginapan/${encodeURIComponent(i.slug)}`, i.updated_at)),
    '</urlset>',
    '',
  ].join('\n')
}

export const robotsTxt = (asal: string) => `User-agent: *\nAllow: /\n\nSitemap: ${asal}/sitemap.xml\n`
