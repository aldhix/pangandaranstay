import { detailTiruan, labelHariTiruan } from '../mocks/detail.ts'
import type { DetailPenginapan, OpsiItem } from '../types/api.ts'

export class GalatHttp extends Error {
  status: number
  constructor(status: number) {
    super(`HTTP ${status}`)
    this.status = status
  }
}

function tunda<T>(nilai: () => T, signal?: AbortSignal, ms = 400): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const batal = () => reject(new DOMException('Dibatalkan', 'AbortError'))
    if (signal?.aborted) return batal()
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      try {
        resolve(nilai())
      } catch (e) {
        reject(e)
      }
    }, ms)
    const onAbort = () => {
      clearTimeout(t)
      batal()
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/** 4a: data tiruan. 4c: GET /accommodations/{slug}; 404 → GalatHttp(404). */
export function ambilDetail(slug: string, signal?: AbortSignal): Promise<DetailPenginapan> {
  return tunda(() => {
    const d = detailTiruan[slug]
    if (!d) throw new GalatHttp(404)
    return d
  }, signal)
}

/** 4a: label jenis hari tiruan. 4c: day_types dari ambilOpsiFilter (/catalog/options). */
export function ambilLabelHari(signal?: AbortSignal): Promise<OpsiItem[]> {
  return tunda(() => labelHariTiruan, signal, 0)
}
