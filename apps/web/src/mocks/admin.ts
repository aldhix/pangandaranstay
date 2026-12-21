// DATA TIRUAN F07 (langkah 4a). Dihapus di 4c saat disambung ke API.
import type { DashboardAdmin } from '../api/admin.ts'

export const MOCK_EMAIL = 'admin@pangandaranstay.test'
export const MOCK_PASSWORD = 'rahasia123'

export const mockDashboard: DashboardAdmin = {
  counts: [
    { status: 'pending', label: 'Menunggu tinjauan', total: 3 },
    { status: 'published', label: 'Terbit', total: 24 },
    { status: 'draft', label: 'Draft', total: 2 },
    { status: 'rejected', label: 'Ditolak', total: 1 },
  ],
  recent: [
    { id: 31, name: 'Homestay Pondok Bambu', location: 'Batu Karas', submitted_at: '2026-12-21T02:15:00Z' },
    { id: 30, name: 'Villa Senja Pangandaran', location: 'Pantai Barat', submitted_at: '2026-12-20T09:40:00Z' },
    { id: 29, name: 'Guest House Melati', location: 'Green Canyon', submitted_at: '2026-12-18T14:05:00Z' },
  ],
}
