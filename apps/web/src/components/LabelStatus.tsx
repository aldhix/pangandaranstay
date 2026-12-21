import type { StatusAdmin } from '../types/api.ts'

export const labelStatus: Record<StatusAdmin, string> = { pending: 'Menunggu tinjauan', published: 'Terbit', draft: 'Draft', rejected: 'Ditolak' }

const warna: Record<StatusAdmin, string> = {
  pending: 'bg-warning/15 text-warning',
  published: 'bg-success/15 text-success',
  draft: 'bg-surface-2 text-muted',
  rejected: 'bg-danger/15 text-danger',
}

/** Label status berwarna (kuning/hijau/abu-abu/merah). Teks dari API (`label`) bila ada. */
export function LabelStatus({ status, label }: { status: StatusAdmin; label?: string }) {
  return <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${warna[status]}`}>{label ?? labelStatus[status]}</span>
}
