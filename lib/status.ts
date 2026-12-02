/**
 * Label & warna status. Nilai enum mengikuti docs/PRD.md (4.3, 4.4, 11.2).
 * Status pesanan dan status pembayaran SELALU terpisah (prompt desain 4.4, PRD 4.4).
 *
 * Catatan: PRD 4.3 belum menetapkan nama enum (kode) untuk status pesanan;
 * kunci snake_case di bawah adalah usulan dan perlu dicocokkan saat skema dibuat.
 */

export type BadgeTone = "neutral" | "navy" | "gold" | "success" | "warning" | "danger" | "info";

type StatusDef = { label: string; tone: BadgeTone; description: string };

export const ORDER_STATUS = {
  draft: { label: "Draf", tone: "neutral", description: "Klien sedang mengisi form" },
  awaiting_dp: { label: "Menunggu DP", tone: "warning", description: "Form terkirim, tagihan DP dibuat" },
  awaiting_verification: {
    label: "Menunggu Verifikasi",
    tone: "info",
    description: "DP masuk atau bukti QRIS diunggah, menunggu admin",
  },
  needs_revision: { label: "Perlu Revisi", tone: "warning", description: "Admin meminta perbaikan data" },
  processing: { label: "Diproses", tone: "navy", description: "Pesanan disetujui, undangan sedang dibuat" },
  awaiting_client_approval: {
    label: "Menunggu Persetujuan Klien",
    tone: "gold",
    description: "Pratinjau undangan dikirim, wajib disetujui klien",
  },
  ready_to_send: { label: "Siap Disebar", tone: "success", description: "Undangan final, siap broadcast" },
  sent: { label: "Disebar", tone: "navy", description: "Broadcast terkirim" },
  ongoing: { label: "Berlangsung", tone: "info", description: "Hari acara" },
  results_held: {
    label: "Hasil Ditahan",
    tone: "warning",
    description: "Acara usai, belum lunas; hasil buku tamu ditahan",
  },
  completed: { label: "Selesai", tone: "success", description: "Acara usai, lunas, laporan diserahkan" },
  rejected: { label: "Ditolak", tone: "danger", description: "Pesanan ditolak admin" },
  cancelled: { label: "Dibatalkan", tone: "neutral", description: "Pesanan dibatalkan" },
  expired: { label: "Kedaluwarsa", tone: "neutral", description: "Lewat batas bayar DP" },
} as const satisfies Record<string, StatusDef>;

export const PAYMENT_STATUS = {
  unpaid: { label: "Belum Bayar", tone: "warning", description: "DP belum masuk atau belum terverifikasi" },
  dp: { label: "DP", tone: "info", description: "DP 50% terverifikasi, booking terkunci" },
  paid: { label: "Lunas", tone: "success", description: "Seluruh tagihan terverifikasi" },
} as const satisfies Record<string, StatusDef>;

/** Status satu transaksi pembayaran (tabel payments). */
export const PAYMENT_TRANSACTION_STATUS = {
  pending: { label: "Menunggu Pembayaran", tone: "neutral", description: "Tagihan dibuat" },
  awaiting_verification: { label: "Menunggu Verifikasi", tone: "info", description: "Bukti QRIS diunggah" },
  paid: { label: "Dibayar", tone: "success", description: "Terverifikasi" },
  rejected: { label: "Ditolak", tone: "danger", description: "Bukti/transaksi ditolak" },
  expired: { label: "Kedaluwarsa", tone: "neutral", description: "Lewat batas bayar" },
  refunded: { label: "Dikembalikan", tone: "neutral", description: "Dana dikembalikan" },
} as const satisfies Record<string, StatusDef>;

export const INVITATION_STATUS = {
  draft: { label: "Draf", tone: "neutral", description: "Undangan sedang disiapkan" },
  published: { label: "Terbit", tone: "success", description: "Undangan aktif" },
} as const satisfies Record<string, StatusDef>;

export const BROADCAST_STATUS = {
  draft: { label: "Draf", tone: "neutral", description: "Broadcast belum dijadwalkan" },
  scheduled: { label: "Terjadwal", tone: "info", description: "Menunggu waktu kirim" },
  sending: { label: "Mengirim", tone: "navy", description: "Sistem sedang mengirim" },
  done: { label: "Selesai", tone: "success", description: "Semua pesan diproses" },
} as const satisfies Record<string, StatusDef>;

/** Status kirim per tamu — hanya dari webhook penyedia. */
export const DELIVERY_STATUS = {
  queued: { label: "Antre", tone: "neutral", description: "Menunggu dikirim" },
  sent: { label: "Terkirim", tone: "info", description: "Dikirim ke penyedia" },
  delivered: { label: "Diterima", tone: "success", description: "Sampai di perangkat tamu" },
  read: { label: "Dibaca", tone: "success", description: "Dibuka tamu" },
  failed: { label: "Gagal", tone: "danger", description: "Tidak terkirim" },
} as const satisfies Record<string, StatusDef>;

export const RSVP_STATUS = {
  pending: { label: "Belum Merespons", tone: "neutral", description: "" },
  attending: { label: "Hadir", tone: "success", description: "" },
  not_attending: { label: "Tidak Hadir", tone: "danger", description: "" },
} as const satisfies Record<string, StatusDef>;

export const CHECKIN_STATUS = {
  valid: { label: "Sudah Check-in", tone: "success", description: "Check-in sah" },
  duplicate: { label: "Scan Ganda", tone: "warning", description: "QR sudah digunakan" },
  cancelled: { label: "Check-in Dibatalkan", tone: "neutral", description: "Dibatalkan admin/usher" },
} as const satisfies Record<string, StatusDef>;

export type OrderStatus = keyof typeof ORDER_STATUS;
export type PaymentStatus = keyof typeof PAYMENT_STATUS;
export type PaymentTransactionStatus = keyof typeof PAYMENT_TRANSACTION_STATUS;
export type InvitationStatus = keyof typeof INVITATION_STATUS;
export type BroadcastStatus = keyof typeof BROADCAST_STATUS;
export type DeliveryStatus = keyof typeof DELIVERY_STATUS;
export type RsvpStatus = keyof typeof RSVP_STATUS;
export type CheckinStatus = keyof typeof CHECKIN_STATUS;
