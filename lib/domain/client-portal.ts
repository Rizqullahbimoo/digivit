import type { OrderStatus } from "@/lib/status";
import type { GuardResult } from "./orders";
import type { Order, Payment } from "./types";

/**
 * Aturan portal klien (Tahap 4). Keputusan founder 2026-12-04:
 * - batas bayar DP 2 × 24 jam setelah form dikirim, lalu pesanan kedaluwarsa otomatis;
 * - revisi pratinjau undangan maksimal 3 kali;
 * - klien boleh mengubah daftar tamu sampai pratinjau disetujui.
 */
export const DP_PAYMENT_WINDOW_MS = 48 * 60 * 60 * 1000;
export const MAX_PREVIEW_REVISIONS = 3;

/** Status ketika daftar tamu masih boleh diubah klien (sebelum pratinjau disetujui). */
export const CLIENT_GUEST_EDITABLE: readonly OrderStatus[] = [
  "awaiting_dp",
  "awaiting_verification",
  "needs_revision",
  "processing",
  "awaiting_client_approval",
];

export function canClientEditGuests(status: OrderStatus) {
  return CLIENT_GUEST_EDITABLE.includes(status);
}

/** Batas bayar DP dihitung dari waktu form dikirim (PRD F-PAY-07). */
export function dpDueAt(submittedAt: Date) {
  return new Date(submittedAt.getTime() + DP_PAYMENT_WINDOW_MS).toISOString();
}

/**
 * Pesanan Menunggu DP kedaluwarsa bila lewat batas dan DP belum dibayar.
 * Bukti QRIS yang sedang menunggu verifikasi menahan kedaluwarsa: admin yang memutuskan.
 */
export function isDpOverdue(order: Pick<Order, "status">, dp: Pick<Payment, "status" | "dueAt"> | undefined, now: Date) {
  if (order.status !== "awaiting_dp" || !dp) return false;
  if (dp.status !== "pending" && dp.status !== "rejected") return false;
  return now.getTime() > Date.parse(dp.dueAt);
}

export function previewRevisionsLeft(order: Pick<Order, "previewRevisionCount">) {
  return Math.max(0, MAX_PREVIEW_REVISIONS - order.previewRevisionCount);
}

export function guardClientPreviewDecision(order: Pick<Order, "status" | "paymentStatus" | "previewRevisionCount">, decision: "approve" | "revise", note: string): GuardResult {
  if (order.status !== "awaiting_client_approval") return { ok: false, reason: "Pratinjau tidak sedang menunggu persetujuan Anda." };
  if (decision === "approve") {
    if (order.paymentStatus === "unpaid") return { ok: false, reason: "DP belum terverifikasi." };
    return { ok: true };
  }
  if (previewRevisionsLeft(order) <= 0) {
    return { ok: false, reason: `Batas ${MAX_PREVIEW_REVISIONS} kali revisi sudah tercapai. Hubungi admin Digivit untuk perubahan lain.` };
  }
  if (note.trim().length < 10) return { ok: false, reason: "Jelaskan bagian yang perlu diperbaiki (minimal 10 karakter)." };
  return { ok: true };
}

/** Klien hanya boleh membatalkan sendiri dari status yang diizinkan diagram PRD 4.3. */
export function guardClientCancel(order: Pick<Order, "status">, reason: string, confirmed: boolean): GuardResult {
  if (order.status !== "processing") {
    return { ok: false, reason: "Pesanan pada tahap ini tidak bisa dibatalkan dari portal. Hubungi admin Digivit." };
  }
  if (!confirmed) return { ok: false, reason: "Centang pernyataan bahwa DP tidak dikembalikan." };
  if (reason.trim().length < 5) return { ok: false, reason: "Tuliskan alasan pembatalan." };
  return { ok: true };
}

/** Revisi data pesanan oleh klien (Perlu revisi → Menunggu verifikasi). */
export function guardClientResubmit(order: Pick<Order, "status">): GuardResult {
  if (order.status !== "needs_revision") return { ok: false, reason: "Pesanan ini tidak sedang diminta revisi." };
  return { ok: true };
}

/* ------------------------- Timeline progres (prompt desain 7.2) ------------------------- */

export const PROGRESS_STEPS = [
  "Pemesanan",
  "Pembayaran DP",
  "Verifikasi admin",
  "Persiapan undangan",
  "Persetujuan pratinjau",
  "Pengiriman undangan",
  "Acara berlangsung",
  "Laporan selesai",
] as const;

const REACHED: Record<OrderStatus, number> = {
  // jumlah langkah yang sudah selesai
  draft: 0,
  awaiting_dp: 1,
  awaiting_verification: 2,
  needs_revision: 2,
  processing: 3,
  awaiting_client_approval: 4,
  ready_to_send: 5,
  sent: 6,
  ongoing: 6,
  results_held: 7,
  completed: 8,
  rejected: 2,
  cancelled: 3,
  expired: 1,
};

export type ProgressState = { done: number; stopped: boolean; steps: { label: string; state: "done" | "current" | "todo" }[] };

/**
 * Posisi pesanan di timeline 8 langkah. "Pembayaran DP" dianggap selesai hanya bila
 * DP terverifikasi (bukan sekadar bukti diunggah).
 */
export function orderProgress(order: Pick<Order, "status" | "paymentStatus">): ProgressState {
  let done = REACHED[order.status];
  if (done >= 2 && order.paymentStatus === "unpaid") done = 1;
  const stopped = ["rejected", "cancelled", "expired"].includes(order.status);
  return {
    done,
    stopped,
    steps: PROGRESS_STEPS.map((label, i) => ({ label, state: i < done ? "done" : i === done && !stopped ? "current" : "todo" })),
  };
}

/** Langkah berikutnya yang perlu dilakukan klien (untuk kartu utama dashboard). */
export type ClientNextAction =
  | { kind: "pay_dp" | "reupload_proof" | "pay_settlement" | "review_preview" | "fix_order" | "unlock_results" | "choose_wa_text"; label: string }
  | { kind: "wait"; label: string }
  | null;

export function clientNextAction(order: Pick<Order, "status" | "paymentStatus" | "resultsLocked"> & { wa?: Pick<Order["wa"], "status"> }, payments: Pick<Payment, "type" | "status">[]): ClientNextAction {
  // Tahap 4b: teks undangan WhatsApp dipilih klien setelah acara dibuat, sebelum dikirim.
  const needsWaText = order.wa && ["none", "draft", "changes_requested"].includes(order.wa.status);
  const waText: ClientNextAction = { kind: "choose_wa_text", label: order.wa?.status === "changes_requested" ? "Perbaiki Teks Undangan WhatsApp" : "Pilih Teks Undangan WhatsApp" };
  const dp = payments.find((p) => p.type === "dp");
  const settlement = payments.find((p) => p.type === "settlement");
  switch (order.status) {
    case "awaiting_dp":
      return dp?.status === "rejected" ? { kind: "reupload_proof", label: "Unggah Ulang Bukti Bayar" } : { kind: "pay_dp", label: "Bayar DP" };
    case "awaiting_verification":
      if (dp?.status === "rejected") return { kind: "reupload_proof", label: "Unggah Ulang Bukti Bayar" };
      return { kind: "wait", label: "Pesanan Anda sedang kami verifikasi." };
    case "needs_revision":
      return { kind: "fix_order", label: "Perbaiki Data Pesanan" };
    case "processing":
      return needsWaText ? waText : { kind: "wait", label: "Undangan Anda sedang kami siapkan." };
    case "awaiting_client_approval":
      return { kind: "review_preview", label: "Tinjau Pratinjau Undangan" };
    case "results_held":
      return { kind: "unlock_results", label: "Selesaikan Pelunasan" };
    case "ready_to_send":
      if (needsWaText) return waText;
      break;
  }
  if (order.paymentStatus === "dp" && settlement && (settlement.status === "pending" || settlement.status === "rejected")) {
    return { kind: "pay_settlement", label: "Bayar Pelunasan" };
  }
  return null;
}

/** Penjelasan status untuk klien (bahasa sapaan "Anda"; label badge tetap dari lib/status.ts). */
export const CLIENT_STATUS_TEXT: Record<OrderStatus, string> = {
  draft: "Form pemesanan belum dikirim.",
  awaiting_dp: "Pesanan terkirim. Bayar DP dalam 2 × 24 jam agar pesanan diproses.",
  awaiting_verification: "Admin Digivit sedang memeriksa data dan pembayaran DP Anda.",
  needs_revision: "Ada data yang perlu Anda perbaiki sebelum pesanan diproses.",
  processing: "Tim Digivit sedang menyiapkan undangan Anda.",
  awaiting_client_approval: "Pratinjau undangan siap. Silakan tinjau, lalu setujui atau minta revisi.",
  ready_to_send: "Pratinjau disetujui. Undangan siap dikirim ke tamu.",
  sent: "Undangan sudah dikirim ke tamu. Pantau konfirmasi kehadiran di sini.",
  ongoing: "Acara sedang berlangsung. Kehadiran tamu tercatat langsung.",
  results_held: "Data kehadiran Anda sudah siap. Selesaikan pelunasan untuk membukanya.",
  completed: "Acara selesai dan laporan kehadiran tersedia.",
  rejected: "Pesanan ditolak admin. Hubungi admin Digivit untuk informasi lebih lanjut.",
  cancelled: "Pesanan dibatalkan.",
  expired: "DP tidak dibayar dalam 2 × 24 jam, pesanan kedaluwarsa.",
};
