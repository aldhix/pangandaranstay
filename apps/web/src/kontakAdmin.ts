import { config } from './config.ts'

const PESAN = 'Halo admin PangandaranStay, saya mau bertanya.'

/** Tautan wa.me ke admin; null bila nomor kosong (tombol disembunyikan). */
export function linkWhatsAppAdmin(nomor: string = config.adminWhatsApp): string | null {
  const angka = nomor.replace(/\D/g, '')
  return angka ? `https://wa.me/${angka}?text=${encodeURIComponent(PESAN)}` : null
}
