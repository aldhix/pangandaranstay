import { describe, expect, it } from 'vitest'
import { linkWhatsAppAdmin } from './kontakAdmin.ts'

describe('linkWhatsAppAdmin', () => {
  it('membersihkan tanda selain angka', () => {
    expect(linkWhatsAppAdmin('+62 812-3456-7890')).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/)
  })
  it('nomor kosong → null (tombol disembunyikan)', () => {
    expect(linkWhatsAppAdmin('')).toBeNull()
    expect(linkWhatsAppAdmin(' - ')).toBeNull()
  })
})
