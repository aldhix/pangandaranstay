import { describe, expect, it } from 'vitest'
import { escapeHtml, metaDetail, sisipMeta } from './seo.ts'
import { detailKontrak } from './test-kontrak.ts'
import type { DetailPenginapan } from './types/api.ts'

const asal = 'https://pangandaranstay.id'
const html =
  '<html><head><meta name="description" content="Default" />\n<title>PangandaranStay</title></head><body><div id="root"></div></body></html>'

describe('metaDetail', () => {
  it('lengkap: kategori, lokasi, harga, potongan deskripsi', () => {
    const m = metaDetail(detailKontrak, asal)
    expect(m.title).toBe('Hotel Surya Pantai · PangandaranStay')
    expect(m.description).toBe(
      `Hotel di ${detailKontrak.location.name} · mulai Rp${detailKontrak.price_from.toLocaleString('id-ID')}/malam. Hotel lima menit dari pantai.`,
    )
    expect(m.image).toBe(detailKontrak.images[0])
    expect(m.url).toBe(`${asal}/penginapan/hotel-surya-pantai`)
  })

  it('tanpa kamar dan tanpa deskripsi → hanya kategori di lokasi', () => {
    const d: DetailPenginapan = { ...detailKontrak, room_types: [], price_from: 0, description: null }
    expect(metaDetail(d, asal).description).toBe(`Hotel di ${detailKontrak.location.name}`)
  })

  it('tanpa foto → ikon situs (URL penuh)', () => {
    expect(metaDetail({ ...detailKontrak, images: [] }, asal).image).toBe(`${asal}/apple-touch-icon.png`)
  })

  it('deskripsi panjang dipotong di batas kata, ≤ 160 karakter, diakhiri …', () => {
    const d = { ...detailKontrak, description: 'Kamar luas dan bersih\n\ndekat pantai '.repeat(20) }
    const desc = metaDetail(d, asal).description
    expect(desc.length).toBeLessThanOrEqual(160)
    expect(desc.endsWith('…')).toBe(true)
    expect(desc).not.toMatch(/\s…$/)
    expect(desc).not.toContain('\n')
  })
})

describe('sisipMeta', () => {
  const m = metaDetail({ ...detailKontrak, name: 'A & B "<Villa>"' }, asal)

  it('mengganti title + description dan menambah og + canonical, tanpa dobel', () => {
    const hasil = sisipMeta(html, m)
    expect(hasil.match(/<title>/g)).toHaveLength(1)
    expect(hasil.match(/name="description"/g)).toHaveLength(1)
    expect(hasil).toContain(`<title>${escapeHtml(m.title)}</title>`)
    expect(hasil).toContain(`<meta property="og:image" content="${escapeHtml(m.image)}" />`)
    expect(hasil).toContain(`<link rel="canonical" href="${m.url}" />`)
    expect(hasil).not.toContain('content="Default"')
  })

  it('karakter < " & di-escape', () => {
    const hasil = sisipMeta(html, m)
    expect(hasil).toContain('A &amp; B &quot;&lt;Villa&gt;&quot;')
    expect(hasil).not.toContain('"<Villa>"')
  })
})
