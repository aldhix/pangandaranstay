// Cloudflare Pages Function: /sitemap.xml dari GET /api/sitemap. API gagal → 503 (crawler mencoba lagi).
import { apiBaseDari, buatSitemap, type ItemSitemap } from '../src/seo.ts'

type Konteks = { request: Request; env: { VITE_API_URL?: string } }

export async function onRequestGet(ctx: Konteks): Promise<Response> {
  const asal = new URL(ctx.request.url).origin
  try {
    const res = await fetch(`${apiBaseDari(ctx.env.VITE_API_URL, asal)}/sitemap`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`API ${res.status}`)
    const { data } = (await res.json()) as { data: ItemSitemap[] }
    return new Response(buatSitemap(asal, data), {
      headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
    })
  } catch {
    return new Response('Sitemap sementara tidak tersedia.', { status: 503, headers: { 'retry-after': '3600' } })
  }
}
