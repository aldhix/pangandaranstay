import { afterEach, describe, expect, it, vi } from 'vitest'
import { SISI_MAKS, perkecilFoto } from './perkecil.ts'

const asli = new File([new Uint8Array(10)], 'kamar.png', { type: 'image/png' })

afterEach(() => vi.unstubAllGlobals())

describe('perkecilFoto', () => {
  it('memperkecil ke sisi terpanjang 1600 px dan menyimpan ulang jadi JPEG (EXIF terbuang)', async () => {
    const close = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4000, height: 3000, close }))
    const ctx = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() }
    let kanvas: { width: number; height: number } | undefined
    const buat = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag !== 'canvas') return buat(tag)
      const c = { width: 0, height: 0, getContext: () => ctx, toBlob: (cb: (b: Blob) => void, type: string, q: number) => cb(new Blob(['x'], { type: `${type};q=${q}` })) }
      kanvas = c
      return c as unknown as HTMLCanvasElement
    })
    const hasil = await perkecilFoto(asli)
    expect(kanvas).toMatchObject({ width: SISI_MAKS, height: 1200 })
    expect(ctx.drawImage).toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
    expect(hasil.name).toBe('kamar.jpg')
    expect(hasil.type).toBe('image/jpeg')
    vi.restoreAllMocks()
  })

  it('foto kecil tidak diperbesar, tetap disimpan ulang', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 800, height: 600, close: vi.fn() }))
    const buat = document.createElement.bind(document)
    let kanvas: { width: number; height: number } | undefined
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag !== 'canvas') return buat(tag)
      const c = { width: 0, height: 0, getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn() }), toBlob: (cb: (b: Blob) => void) => cb(new Blob(['x'])) }
      kanvas = c
      return c as unknown as HTMLCanvasElement
    })
    const hasil = await perkecilFoto(asli)
    expect(kanvas).toMatchObject({ width: 800, height: 600 })
    expect(hasil.type).toBe('image/jpeg')
    vi.restoreAllMocks()
  })

  it('browser tanpa dukungan → file asli dikirim apa adanya', async () => {
    vi.stubGlobal('createImageBitmap', undefined)
    expect(await perkecilFoto(asli)).toBe(asli)
  })
})
