import { Loader2, LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { GalatLogin, login, sudahLogin } from '../../api/admin.ts'
import { Isian } from '../../components/wizard/Isian.tsx'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mengirim, setMengirim] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)

  if (sudahLogin()) return <Navigate to="/admin" replace />

  const ubah = (set: (v: string) => void) => (v: string) => {
    set(v)
    setGalat(null)
  }

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    if (mengirim) return
    if (!email.trim() || !password) {
      setGalat('Isi email dan password.')
      return
    }
    setMengirim(true)
    setGalat(null)
    try {
      await login(email, password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setGalat(err instanceof GalatLogin ? err.message : 'Gagal terhubung ke server. Coba lagi.')
      setMengirim(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <form onSubmit={kirim} noValidate className="w-full max-w-sm space-y-4 rounded-xl border bg-surface p-6 shadow-sm">
        <div className="flex flex-col items-center gap-2 pb-2 text-center">
          <img src="/logo.svg" alt="" width="40" height="40" className="size-10" />
          <h1 className="text-base font-semibold">Masuk Admin</h1>
          <p className="text-xs text-muted">PangandaranStay</p>
        </div>
        <Isian label="Email" type="email" inputMode="email" autoComplete="username" value={email} onChange={ubah(setEmail)} />
        <Isian label="Password" type="password" autoComplete="current-password" value={password} onChange={ubah(setPassword)} />
        <div className="space-y-1 pt-2">
          <button
            type="submit"
            disabled={mengirim}
            className="sentuh inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 ease-out hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mengirim ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogIn className="size-4" aria-hidden="true" />}
            Masuk
          </button>
          {galat && (
            <p role="alert" className="text-center text-xs text-danger">
              {galat}
            </p>
          )}
        </div>
      </form>
    </div>
  )
}
