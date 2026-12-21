import { BedDouble, Check, Tags, CircleUser, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router'
import { logout, sudahLogin } from '../api/admin.ts'
import { pilihanTema } from '../components/PilihTema.tsx'
import { bacaTema, gantiTema, type Tema } from '../tema.ts'

const menu = [
  { ke: '/admin', label: 'Dashboard', Ikon: LayoutDashboard },
  { ke: '/admin/penginapan', label: 'Penginapan', Ikon: BedDouble },
  { ke: '/admin/kategori-kawasan', label: 'Kategori & Kawasan', Ikon: Tags },
]

const KUNCI_CIUT = 'admin_sidebar_ciut'
const kelasItemMenu = 'sentuh flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 ease-out hover:bg-surface-2'

function MenuAkun() {
  const navigate = useNavigate()
  const [buka, setBuka] = useState(false)
  const [tema, setTema] = useState<Tema>(bacaTema)
  const [keluar, setKeluar] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!buka) return
    const luar = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setBuka(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setBuka(false)
    document.addEventListener('pointerdown', luar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', luar)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  const keluarAkun = async () => {
    if (keluar) return
    setKeluar(true)
    try {
      await logout()
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title="Menu akun"
        aria-label="Menu akun"
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={() => setBuka((b) => !b)}
        className="sentuh inline-flex size-8 items-center justify-center rounded-full text-muted transition-colors duration-150 ease-out hover:bg-surface-2 hover:text-fg"
      >
        <CircleUser className="size-5" />
      </button>
      {buka && (
        <div role="menu" aria-label="Akun" className="absolute right-0 z-30 mt-2 w-44 rounded-lg border bg-surface p-1 shadow-lg">
          <p className="px-2 pb-1 pt-1.5 text-xs text-muted">Tema</p>
          {pilihanTema.map(({ nilai, label, Ikon }) => (
            <button
              key={nilai}
              type="button"
              role="menuitemradio"
              aria-checked={tema === nilai}
              onClick={() => {
                gantiTema(nilai)
                setTema(nilai)
              }}
              className={kelasItemMenu}
            >
              <Ikon className="size-4 text-muted" />
              <span className="flex-1 text-left">{label}</span>
              {tema === nilai && <Check className="size-4 text-accent" />}
            </button>
          ))}
          <div className="my-1 border-t" />
          <button type="button" role="menuitem" onClick={keluarAkun} disabled={keluar} className={`${kelasItemMenu} disabled:cursor-not-allowed disabled:opacity-50`}>
            <LogOut className="size-4 text-muted" />
            <span className="flex-1 text-left">Logout</span>
          </button>
        </div>
      )}
    </div>
  )
}

function DaftarMenu({ ciut, onPilih }: { ciut: boolean; onPilih?: () => void }) {
  return (
    <nav aria-label="Menu admin" className="flex flex-col gap-1 p-2">
      {menu.map(({ ke, label, Ikon }) => (
        <NavLink
          key={ke}
          to={ke}
          end={ke === '/admin'}
          onClick={onPilih}
          title={ciut ? label : undefined}
          aria-label={ciut ? label : undefined}
          className={({ isActive }) =>
            `sentuh flex h-9 items-center gap-2 rounded-md px-2.5 text-sm transition-colors duration-150 ease-out ${
              isActive ? 'bg-surface-2 font-medium text-accent' : 'text-muted hover:bg-surface-2 hover:text-fg'
            } ${ciut ? 'justify-center' : ''}`
          }
        >
          <Ikon className="size-4 shrink-0" />
          {!ciut && <span>{label}</span>}
        </NavLink>
      ))}
    </nav>
  )
}

export default function LayoutAdmin() {
  const [ciut, setCiut] = useState(() => localStorage.getItem(KUNCI_CIUT) === '1')
  const [drawer, setDrawer] = useState(false)
  const tombolDrawer = useRef<HTMLButtonElement>(null)
  const tutupDrawer = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!drawer) return
    tutupDrawer.current?.focus()
    const tombol = tombolDrawer.current
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('keydown', esc)
      tombol?.focus()
    }
  }, [drawer])

  if (!sudahLogin()) return <Navigate to="/admin/login" replace />

  const ubahCiut = () => {
    setCiut((c) => {
      localStorage.setItem(KUNCI_CIUT, c ? '0' : '1')
      return !c
    })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-surface px-3">
        <button
          ref={tombolDrawer}
          type="button"
          title="Buka menu"
          aria-label="Buka menu"
          onClick={() => setDrawer(true)}
          className="sentuh inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg md:hidden"
        >
          <Menu className="size-4" />
        </button>
        <button
          type="button"
          title={ciut ? 'Lebarkan menu' : 'Ciutkan menu'}
          aria-label={ciut ? 'Lebarkan menu' : 'Ciutkan menu'}
          onClick={ubahCiut}
          className="sentuh hidden size-8 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-surface-2 hover:text-fg md:inline-flex"
        >
          {ciut ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
        <span className="flex flex-1 items-center gap-2 text-sm font-semibold">
          <img src="/logo.svg" alt="" width="24" height="24" className="size-6" />
          <span>
            Pangandaran<span className="text-accent">Stay</span> <span className="font-normal text-muted">Admin</span>
          </span>
        </span>
        <MenuAkun />
      </header>

      <div className="flex flex-1">
        <aside className={`hidden shrink-0 border-r bg-surface transition-[width] duration-200 ease-out md:block ${ciut ? 'w-14' : 'w-52'}`}>
          <DaftarMenu ciut={ciut} />
        </aside>

        {drawer && (
          <div className="fixed inset-0 z-40 md:hidden">
            <button type="button" aria-label="Tutup menu" onClick={() => setDrawer(false)} className="absolute inset-0 bg-fg/30" />
            <aside role="dialog" aria-modal="true" aria-label="Menu" className="relative flex h-full w-64 flex-col bg-surface shadow-lg">
              <div className="flex h-14 items-center justify-between border-b px-3">
                <span className="text-sm font-semibold">Menu</span>
                <button
                  ref={tutupDrawer}
                  type="button"
                  title="Tutup menu"
                  aria-label="Tutup menu"
                  onClick={() => setDrawer(false)}
                  className="sentuh inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2"
                >
                  <X className="size-4" />
                </button>
              </div>
              <DaftarMenu ciut={false} onPilih={() => setDrawer(false)} />
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
