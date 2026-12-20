import { BrowserRouter, Route, Routes } from 'react-router'
import Beranda from './pages/Beranda.tsx'
import Detail from './pages/Detail.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Beranda />} />
        <Route path="/penginapan/:slug" element={<Detail />} />
        <Route path="*" element={<Beranda />} />
      </Routes>
    </BrowserRouter>
  )
}
