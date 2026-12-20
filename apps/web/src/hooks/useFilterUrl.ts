import { useCallback, useEffect, useState } from 'react'
import type { FilterKatalog, OpsiFilter, Urutan } from '../types/api.ts'

const URUTAN: Urutan[] = ['terbaru', 'harga_asc', 'harga_desc']

// Hanya id angka positif; selain itu diabaikan agar API tidak membalas 422.
const idValid = (v: string | null) => (v && /^[1-9]\d*$/.test(v) ? v : '')

const HARI = ['weekday', 'weekend', 'holiday']
const kunciValid = (v: string) => /^[a-z0-9_-]{1,40}$/.test(v)

export function bacaFilter(search: string): FilterKatalog {
  const p = new URLSearchParams(search)
  const urut = p.get('urut') as Urutan
  return {
    q: p.get('q') ?? '',
    kategori: idValid(p.get('kategori')),
    kawasan: idValid(p.get('kawasan')),
    urut: URUTAN.includes(urut) ? urut : 'terbaru',
    hari: HARI.includes(p.get('hari') ?? '') ? (p.get('hari') as string) : '',
    harga: kunciValid(p.get('harga') ?? '') ? (p.get('harga') as string) : '',
    tamu: /^([1-9]|1\d|20)$/.test(p.get('tamu') ?? '') ? (p.get('tamu') as string) : '',
    fasilitas: [...new Set((p.get('fasilitas') ?? '').split(',').filter(kunciValid))],
  }
}

/** Nilai hari/harga/fasilitas yang tak dikenal opsi API dibuang (hindari 422). Tanpa opsi: ketiganya dibuang. */
export function saringDenganOpsi(filter: FilterKatalog, opsi: OpsiFilter | null): FilterKatalog {
  const hari = opsi?.day_types.some((d) => d.key === filter.hari) ? filter.hari : ''
  const harga = opsi?.price_ranges.some((r) => r.key === filter.harga) ? filter.harga : ''
  const kunci = new Set([...(opsi?.facilities.accommodation ?? []), ...(opsi?.facilities.room ?? [])].map((f) => f.key))
  const fasilitas = filter.fasilitas.filter((k) => kunci.has(k))
  if (hari === filter.hari && harga === filter.harga && fasilitas.length === filter.fasilitas.length) return filter
  return { ...filter, hari, harga, fasilitas }
}

function tulis(filter: FilterKatalog): string {
  const p = new URLSearchParams(window.location.search) // pertahankan parameter lain 
  const nilai: Record<keyof FilterKatalog, string> = {
    q: filter.q,
    kategori: filter.kategori,
    kawasan: filter.kawasan,
    urut: filter.urut === 'terbaru' ? '' : filter.urut,
    hari: filter.hari,
    harga: filter.harga,
    tamu: filter.tamu,
    fasilitas: filter.fasilitas.join(','),
  }
  for (const [k, v] of Object.entries(nilai)) {
    if (v) p.set(k, v)
    else p.delete(k)
  }
  const s = p.toString()
  return window.location.pathname + (s ? `?${s}` : '')
}

/** Filter katalog yang disimpan di URL query. `replace` untuk ketikan cari, selain itu pushState. */
export function useFilterUrl() {
  const [filter, setFilterState] = useState<FilterKatalog>(() => bacaFilter(window.location.search))

  useEffect(() => {
    const ikuti = () => setFilterState(bacaFilter(window.location.search))
    window.addEventListener('popstate', ikuti)
    return () => window.removeEventListener('popstate', ikuti)
  }, [])

  const setFilter = useCallback((ubah: Partial<FilterKatalog>, replace = false) => {
    setFilterState((lama) => {
      const baru = { ...lama, ...ubah }
      const url = tulis(baru)
      if (replace) window.history.replaceState(null, '', url)
      else window.history.pushState(null, '', url)
      return baru
    })
  }, [])

  return [filter, setFilter] as const
}
