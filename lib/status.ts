/**
 * SUMBER TUNGGAL status Digivit: kode enum, label Bahasa Indonesia, warna badge.
 * Nilai mengikuti docs/PRD.md (4.3, 4.4, 11.2). Bila PRD berubah, ubah di sini dulu;
 * UI, skema database, dan validasi harus mengambil dari file ini.
 *
 * Status pesanan dan status pembayaran SELALU terpisah (PRD 4.4).
 * Status undangan, broadcast, dan kirim per tamu juga tiga set terpisah (PRD 11.2).
 */

export type BadgeTone = "neutral" | "navy" | "gold" | "success" | "warning" | "danger" | "info";

type StatusDef = { label: string; tone: BadgeTone; description: string };

/* =====================================================================
   STATUS PESANAN — PRD 4.3 (14 status)
   Kode snake_case disetujui founder (2 Desember 2026). Urutan = urutan tabel PRD 4.3
   ("Ditolak / Dibatalkan / Kedaluwarsa" dipecah menjadi tiga kode).
   ===================================================================== */

export const ORDER_STATUSES = [
  "draft", //                    Draf
  "awaiting_dp", //              Menunggu DP
  "awaiting_verification", //    Menunggu verifikasi
  "needs_revision", //           Perlu revisi
  "processing", //               Diproses
  "awaiting_client_approval", // Menunggu persetujuan klien
  "ready_to_send", //            Siap disebar
  "sent", //                     Disebar
  "ongoing", //                  Berlangsung
  "results_held", //             Hasil ditahan
  "completed", //                Selesai
  "rejected", //                 Ditolak
  "cancelled", //                Dibatalkan
  "expired", //                  Kedaluwarsa
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

type OrderStatusDef = StatusDef & {
  /** Kolom "Siapa yang mengubah" di tabel PRD 4.3. */
  changedBy: string;
};

export const ORDER_STATUS: Record<OrderStatus, OrderStatusDef> = {
  draft: { label: "Draf", tone: "neutral", description: "Klien sedang mengisi form", changedBy: "Klien" },
  awaiting_dp: {
    label: "Menunggu DP",
    tone: "warning",
    description: "Form terkirim, tagihan DP dibuat",
    changedBy: "Sistem",
  },
  awaiting_verification: {
    label: "Menunggu Verifikasi",
    tone: "info",
    description: "DP masuk (gateway, otomatis) atau bukti bayar QRIS statis diunggah (perlu dicek admin)",
    changedBy: "Sistem / Klien",
  },
  needs_revision: {
    label: "Perlu Revisi",
    tone: "warning",
    description: "Admin meminta perbaikan data",
    changedBy: "Admin",
  },
  processing: {
    label: "Diproses",
    tone: "navy",
    description: "Pesanan disetujui, undangan sedang dibuat",
    changedBy: "Admin",
  },
  awaiting_client_approval: {
    label: "Menunggu Persetujuan Klien",
    tone: "gold",
    description: "Pratinjau undangan dikirim; wajib disetujui klien sebelum broadcast",
    changedBy: "Admin",
  },
  ready_to_send: { label: "Siap Disebar", tone: "success", description: "Undangan final", changedBy: "Klien / Admin" },
  sent: { label: "Disebar", tone: "navy", description: "Broadcast terkirim", changedBy: "Admin" },
  ongoing: {
    label: "Berlangsung",
    tone: "info",
    description: "Hari acara",
    changedBy: "Sistem (otomatis berdasarkan tanggal)",
  },
  results_held: {
    label: "Hasil Ditahan",
    tone: "warning",
    description:
      "Acara usai tetapi belum lunas; daftar hadir, laporan, dan ekspor ditahan dari klien sampai pelunasan terverifikasi",
    changedBy: "Sistem",
  },
  completed: {
    label: "Selesai",
    tone: "success",
    description: "Acara usai, lunas, laporan diserahkan",
    changedBy: "Admin / Sistem",
  },
  rejected: { label: "Ditolak", tone: "danger", description: "Pesanan tidak dilanjutkan", changedBy: "Admin" },
  cancelled: { label: "Dibatalkan", tone: "neutral", description: "Pesanan tidak dilanjutkan", changedBy: "Admin / Klien" },
  expired: { label: "Kedaluwarsa", tone: "neutral", description: "Lewat batas bayar DP", changedBy: "Sistem" },
};

/**
 * Transisi yang diizinkan, disalin dari diagram state PRD 4.3.
 * Status tanpa transisi keluar adalah status akhir.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  draft: ["awaiting_dp", "cancelled"],
  awaiting_dp: ["awaiting_verification", "expired"],
  awaiting_verification: ["needs_revision", "processing", "rejected"],
  needs_revision: ["awaiting_verification"],
  processing: ["awaiting_client_approval", "cancelled"],
  awaiting_client_approval: ["processing", "ready_to_send"],
  ready_to_send: ["sent"],
  sent: ["ongoing"],
  ongoing: ["completed", "results_held"],
  results_held: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
  expired: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus) {
  return ORDER_STATUS_TRANSITIONS[from].includes(to);
}

export const PAYMENT_STATUS = {
  unpaid: { label: "Belum Bayar", tone: "warning", description: "DP belum masuk atau belum terverifikasi" },
  dp: { label: "DP", tone: "info", description: "DP 50% terverifikasi, booking terkunci" },
  paid: { label: "Lunas", tone: "success", description: "Seluruh tagihan terverifikasi" },
} as const satisfies Record<string, StatusDef>;

/**
 * Nasib DP setelah pesanan berhenti (ditolak/dibatalkan). Keputusan founder 2026-12-03:
 * - dibatalkan klien → DP hangus (PRD 4.4, F-PAY-09);
 * - ditolak/dibatalkan pihak Digivit → "perlu ditinjau" admin, tidak otomatis hangus;
 *   bila bukan kesalahan klien → dikembalikan penuh.
 */
export const DP_RESOLUTION = {
  needs_review: { label: "DP Perlu Ditinjau", tone: "warning", description: "Pesanan dihentikan Digivit; tentukan DP dikembalikan atau hangus" },
  refunded: { label: "DP Dikembalikan", tone: "info", description: "DP dikembalikan penuh ke klien" },
  forfeited: { label: "DP Hangus", tone: "neutral", description: "DP tidak dikembalikan (pembatalan/kesalahan klien)" },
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

/**
 * Status kirim per tamu (tabel broadcast_recipients).
 * Kanal `whatsapp_manual` (Antrian Kirim, Tahap 4b): pending / needs_fix / sent / failed, diisi operator.
 * Kanal API (backlog): queued / sent / delivered / read / failed dari webhook penyedia.
 */
export const DELIVERY_STATUS = {
  pending: { label: "Belum", tone: "neutral", description: "Siap dikirim, menunggu operator" },
  needs_fix: { label: "Perlu Perbaikan", tone: "warning", description: "Nomor kosong/tidak valid; tidak bisa dikirim" },
  queued: { label: "Antre", tone: "neutral", description: "Menunggu dikirim" },
  sent: { label: "Terkirim", tone: "info", description: "Operator mengonfirmasi pesan terkirim" },
  delivered: { label: "Diterima", tone: "success", description: "Sampai di perangkat tamu" },
  read: { label: "Dibaca", tone: "success", description: "Dibuka tamu" },
  failed: { label: "Gagal", tone: "danger", description: "Tidak terkirim" },
} as const satisfies Record<string, StatusDef>;

/** Sesi kirim WhatsApp (Antrian Kirim). "Melewati batas" dihitung, tidak disimpan. */
export const SEND_SESSION_STATUS = {
  scheduled: { label: "Dijadwalkan", tone: "info", description: "Waktu sesi disepakati dengan klien" },
  running: { label: "Berjalan", tone: "navy", description: "WhatsApp klien tertaut, tim sedang mengirim" },
  ended: { label: "Selesai", tone: "success", description: "Logout dikonfirmasi lewat daftar periksa" },
  overdue: { label: "Melewati Batas", tone: "danger", description: "Sesi terbuka lebih lama dari batas" },
} as const satisfies Record<string, StatusDef>;

/** Teks undangan WhatsApp pilihan klien (per pesanan). */
export const WA_TEXT_STATUS = {
  none: { label: "Belum Dipilih", tone: "neutral", description: "Klien belum memilih teks" },
  draft: { label: "Draf Klien", tone: "neutral", description: "Klien sedang menyunting" },
  submitted: { label: "Menunggu Persetujuan", tone: "info", description: "Klien mengirim teks ke admin" },
  changes_requested: { label: "Perlu Diubah", tone: "warning", description: "Admin meminta perubahan" },
  approved: { label: "Disetujui", tone: "success", description: "Teks dikunci admin" },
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

export type PaymentStatus = keyof typeof PAYMENT_STATUS;
export type PaymentTransactionStatus = keyof typeof PAYMENT_TRANSACTION_STATUS;
export type DpResolution = keyof typeof DP_RESOLUTION;
export type InvitationStatus = keyof typeof INVITATION_STATUS;
export type BroadcastStatus = keyof typeof BROADCAST_STATUS;
export type DeliveryStatus = keyof typeof DELIVERY_STATUS;
export type SendSessionStatus = keyof typeof SEND_SESSION_STATUS;
export type WaTextStatus = keyof typeof WA_TEXT_STATUS;
export type RsvpStatus = keyof typeof RSVP_STATUS;
export type CheckinStatus = keyof typeof CHECKIN_STATUS;
