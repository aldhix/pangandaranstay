// Cloudflare Pages Function: sisipkan meta SEO/og ke index.html untuk crawler tanpa JS (WA, Facebook, Google).
// Gagal apa pun (API mati, 404, timeout) → HTML asli; React tetap menangani halaman.
import { apiBaseDari, metaDetail, sisipMeta } from '../../src/seo.ts'
import type { DetailPenginapan } from '../../src/types/api.ts'

type Konteks = {
  request: Request
  env: { VITE_API_URL?: string }
  params: { slug?: string | string[] }
  next: () => Promise<Response>
}

export async function onRequestGet(ctx: Konteks): Promise<Response> {
  const asli = await ctx.next()
  const slug = typeof ctx.params.slug === 'string' ? ctx.params.slug : ''
  if (!slug || !asli.ok || !(asli.headers.get('content-type') ?? '').includes('text/html')) return asli
  try {
    const asal = new URL(ctx.request.url).origin
    const res = await fetch(`${apiBaseDari(ctx.env.VITE_API_URL, asal)}/accommodations/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return asli
    const { data } = (await res.json()) as { data: DetailPenginapan }
    const html = sisipMeta(await asli.text(), metaDetail(data, asal))
    const headers = new Headers(asli.headers)
    headers.delete('content-length')
    headers.delete('etag')
    return new Response(html, { status: 200, headers })
  } catch {
    return asli
  }
}
