import { useCallback, useEffect, useState } from 'react'
import type { FilterKatalog, Urutan } from '../types/api.ts'

const URUTAN: Urutan[] = ['terbaru', 'harga_asc', 'harga_desc']

// Hanya id angka positif; selain itu diabaikan agar API tidak membalas 422.
const idValid = (v: string | null) => (v && /^[1-9]\d*$/.test(v) ? v : '')

export function bacaFilter(search: string): FilterKatalog {
  const p = new URLSearchParams(search)
  const urut = p.get('urut') as Urutan
  return {
    q: p.get('q') ?? '',
    kategori: idValid(p.get('kategori')),
    kawasan: idValid(p.get('kawasan')),
    urut: URUTAN.includes(urut) ? urut : 'terbaru',
  }
}

function tulis(filter: FilterKatalog): string {
  const p = new URLSearchParams(window.location.search) // pertahankan parameter lain 
  const nilai: Record<keyof FilterKatalog, string> = {
    q: filter.q,
    kategori: filter.kategori,
    kawasan: filter.kawasan,
    urut: filter.urut === 'terbaru' ? '' : filter.urut,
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
