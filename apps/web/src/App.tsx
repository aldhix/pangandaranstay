import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import Beranda from './pages/Beranda.tsx'
import Daftar from './pages/Daftar.tsx'
import Detail from './pages/Detail.tsx'
import Tentang from './pages/Tentang.tsx'

// Halaman admin dimuat terpisah agar tidak membebani halaman publik.
const LayoutAdmin = lazy(() => import('./layouts/LayoutAdmin.tsx'))
const Login = lazy(() => import('./pages/admin/Login.tsx'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard.tsx'))
const Penginapan = lazy(() => import('./pages/admin/Penginapan.tsx'))
const Tinjau = lazy(() => import('./pages/admin/Tinjau.tsx'))
const FormPenginapan = lazy(() => import('./pages/admin/FormPenginapan.tsx'))
const KategoriKawasan = lazy(() => import('./pages/admin/KategoriKawasan.tsx'))

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Beranda />} />
          <Route path="/daftar" element={<Daftar />} />
          <Route path="/penginapan/:slug" element={<Detail />} />
          <Route path="/tentang" element={<Tentang />} />
          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin" element={<LayoutAdmin />}>
            <Route index element={<Dashboard />} />
            <Route path="penginapan" element={<Penginapan />} />
            <Route path="penginapan/baru" element={<FormPenginapan />} />
            <Route path="penginapan/:id" element={<Tinjau />} />
            <Route path="penginapan/:id/ubah" element={<FormPenginapan />} />
            <Route path="kategori-kawasan" element={<KategoriKawasan />} />
          </Route>
          <Route path="*" element={<Beranda />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
