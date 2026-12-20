// Ganti tema Terang / Gelap / Sistem (Lean Vibe Kit v1.4.14).
// Salin ke apps/web/src/tema.ts saat F00. Tombolnya di menu akun (docs/kit/DESAIN.md "Tampilan modern").
// Agar tidak berkedip, tempel juga skrip ini di <head> index.html (sebelum CSS):
// <script>try{var t=localStorage.getItem('tema');if(t==='gelap'||(t!=='terang'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}</script>

export type Tema = 'terang' | 'gelap' | 'sistem';

const KUNCI = 'tema';
const media = (): MediaQueryList => window.matchMedia('(prefers-color-scheme: dark)');

export function bacaTema(): Tema {
  const t = localStorage.getItem(KUNCI);
  return t === 'terang' || t === 'gelap' ? t : 'sistem';
}

function pasang(tema: Tema): void {
  const gelap = tema === 'gelap' || (tema === 'sistem' && media().matches);
  document.documentElement.classList.toggle('dark', gelap);
}

/** Simpan pilihan owner dan pasang sekarang. */
export function gantiTema(tema: Tema): void {
  if (tema === 'sistem') localStorage.removeItem(KUNCI);
  else localStorage.setItem(KUNCI, tema);
  pasang(tema);
}

/** Panggil sekali di main.tsx. Mengikuti perubahan tema perangkat bila pilihan = sistem. Mengembalikan fungsi pelepas. */
export function mulaiTema(): () => void {
  pasang(bacaTema());
  const ikuti = (): void => {
    if (bacaTema() === 'sistem') pasang('sistem');
  };
  media().addEventListener('change', ikuti);
  return () => media().removeEventListener('change', ikuti);
}
