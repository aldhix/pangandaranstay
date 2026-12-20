import { useEffect, useRef } from 'react'
import { config } from '../../config.ts'

type PanggilTurnstile = {
  render: (el: HTMLElement, opsi: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: PanggilTurnstile
  }
}

const URL_SKRIP = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let janjiSkrip: Promise<PanggilTurnstile> | null = null

function muatSkrip(): Promise<PanggilTurnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  janjiSkrip ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = URL_SKRIP
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile tidak tersedia')))
    s.onerror = () => {
      janjiSkrip = null
      reject(new Error('Skrip Turnstile gagal dimuat'))
    }
    document.head.appendChild(s)
  })
  return janjiSkrip
}

type Props = {
  /** Berubah = widget di-reset (token sekali pakai, mis. setelah kirim gagal). */
  resetKe: number
  onToken: (token: string | null) => void
  onGalat: (pesan: string) => void
}

/** Widget Cloudflare Turnstile (render eksplisit). Site key dari config; dilepas saat ditutup. */
export function Turnstile({ resetKe, onToken, onGalat }: Props) {
  const wadah = useRef<HTMLDivElement>(null)
  const idWidget = useRef<string | null>(null)
  const cb = useRef({ onToken, onGalat })
  useEffect(() => {
    cb.current = { onToken, onGalat }
  })

  useEffect(() => {
    const kunci = config.turnstileSiteKey
    if (!kunci) {
      cb.current.onGalat('Verifikasi keamanan belum dikonfigurasi.')
      return
    }
    let batal = false
    muatSkrip()
      .then((t) => {
        if (batal || !wadah.current) return
        idWidget.current = t.render(wadah.current, {
          sitekey: kunci,
          callback: (token: string) => cb.current.onToken(token),
          'expired-callback': () => cb.current.onToken(null),
          'error-callback': () => {
            cb.current.onToken(null)
            cb.current.onGalat('Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.')
          },
        })
      })
      .catch(() => {
        if (!batal) cb.current.onGalat('Verifikasi keamanan gagal dimuat. Periksa koneksi lalu muat ulang halaman.')
      })
    return () => {
      batal = true
      if (idWidget.current && window.turnstile) window.turnstile.remove(idWidget.current)
      idWidget.current = null
      cb.current.onToken(null)
    }
  }, [])

  const pertama = useRef(true)
  useEffect(() => {
    if (pertama.current) {
      pertama.current = false
      return
    }
    cb.current.onToken(null)
    if (idWidget.current && window.turnstile) window.turnstile.reset(idWidget.current)
  }, [resetKe])

  return <div ref={wadah} data-testid="turnstile" className="flex min-h-16 items-center justify-center" />
}
