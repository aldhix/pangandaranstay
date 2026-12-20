// Test Cloudflare Pages Function (file test tidak boleh di functions/: semua file di sana = route).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRequestGet as detail } from '../functions/penginapan/[slug].ts'
import { onRequestGet as robots } from '../functions/robots.txt.ts'
import { onRequestGet as sitemap } from '../functions/sitemap.xml.ts'
import { detailKontrak, galatDetailKontrak } from './test-kontrak.ts'

const indexHtml =
  '<!doctype html><html><head><meta name="description" content="Default" />\n<title>PangandaranStay</title></head><body><div id="root"></div></body></html>'
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const halaman = () => new Response(indexHtml, { headers: { 'content-type': 'text/html; charset=utf-8', etag: '"abc"' } })
const env = { VITE_API_URL: 'https://api.contoh.id/' }

function ctxDetail(slug: string) {
  return { request: new Request(`https://web.contoh.id/penginapan/${slug}`), env, params: { slug }, next: () => Promise.resolve(halaman()) }
}

afterEach(() => vi.unstubAllGlobals())

describe('functions/penginapan/[slug]', () => {
  it('API 200 → meta disisipkan, URL API dari env, tanpa etag', async () => {
    const f = vi.fn(() => Promise.resolve(json({ data: detailKontrak })))
    vi.stubGlobal('fetch', f)
    const res = await detail(ctxDetail('hotel-surya-pantai'))
    const html = await res.text()
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe('https://api.contoh.id/api/accommodations/hotel-surya-pantai')
    expect(html.match(/<title>/g)).toHaveLength(1)
    expect(html).toContain('<title>Hotel Surya Pantai · PangandaranStay</title>')
    expect(html).toContain('<meta property="og:url" content="https://web.contoh.id/penginapan/hotel-surya-pantai" />')
    expect(html).toContain('<link rel="canonical" href="https://web.contoh.id/penginapan/hotel-surya-pantai" />')
    expect(res.headers.get('etag')).toBeNull()
  })

  it('API 404 → HTML asli', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json(galatDetailKontrak, 404))))
    expect(await (await detail(ctxDetail('tidak-ada'))).text()).toBe(indexHtml)
  })

  it('JSON API rusak → HTML asli utuh', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ data: { name: 'X' } }))))
    expect(await (await detail(ctxDetail('hotel-surya-pantai'))).text()).toBe(indexHtml)
  })

  it('balasan aset bukan HTML / bukan 200 → diteruskan tanpa memanggil API', async () => {
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    const svg = new Response('<svg/>', { headers: { 'content-type': 'image/svg+xml' } })
    expect(await detail({ ...ctxDetail('a'), next: () => Promise.resolve(svg) })).toBe(svg)
    const tidakUbah = new Response(null, { status: 304 })
    expect(await detail({ ...ctxDetail('a'), next: () => Promise.resolve(tidakUbah) })).toBe(tidakUbah)
    expect(f).not.toHaveBeenCalled()
  })

  it('error jaringan → HTML asli', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('gagal'))))
    expect(await (await detail(ctxDetail('hotel-surya-pantai'))).text()).toBe(indexHtml)
  })
})

describe('functions/sitemap.xml + robots.txt', () => {
  const ctx = { request: new Request('https://web.contoh.id/sitemap.xml'), env }

  it('sitemap berisi beranda + detail terbit dengan lastmod', async () => {
    const data = [{ slug: 'hotel-surya-pantai', updated_at: '2026-12-20T10:00:00+07:00' }]
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ data }))))
    const res = await sitemap(ctx)
    const xml = await res.text()
    expect(res.headers.get('content-type')).toContain('application/xml')
    expect(xml).toContain('<url><loc>https://web.contoh.id/</loc></url>')
    expect(xml).toContain('<loc>https://web.contoh.id/penginapan/hotel-surya-pantai</loc><lastmod>2026-12-20T10:00:00+07:00</lastmod>')
  })

  it('API gagal → 503', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ message: 'x' }, 500))))
    expect((await sitemap(ctx)).status).toBe(503)
  })

  it('robots.txt menunjuk sitemap domain yang sama', async () => {
    const txt = await robots({ request: new Request('https://web.contoh.id/robots.txt') }).text()
    expect(txt).toContain('Sitemap: https://web.contoh.id/sitemap.xml')
  })
})
