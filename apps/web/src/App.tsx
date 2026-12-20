import { BrowserRouter, Route, Routes } from 'react-router'
import Beranda from './pages/Beranda.tsx'
import Daftar from './pages/Daftar.tsx'
import Detail from './pages/Detail.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Beranda />} />
        <Route path="/daftar" element={<Daftar />} />
        <Route path="/penginapan/:slug" element={<Detail />} />
        <Route path="*" element={<Beranda />} />
      </Routes>
    </BrowserRouter>
  )
}
