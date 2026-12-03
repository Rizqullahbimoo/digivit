import { canTransitionOrder, type DpResolution, type OrderStatus } from "@/lib/status";
import type { Order } from "./types";

/**
 * Aksi admin atas pesanan. Setiap aksi = satu transisi pada diagram PRD 4.3.
 * Tombol di UI hanya muncul bila transisinya diizinkan.
 */
export type AdminOrderAction =
  | "approve" //            Menunggu verifikasi → Diproses (membuat acara)
  | "request_revision" //   Menunggu verifikasi → Perlu revisi (wajib catatan)
  | "reject" //             Menunggu verifikasi → Ditolak (wajib alasan)
  | "send_preview" //       Diproses → Menunggu persetujuan klien
  | "record_client_approval" // Menunggu persetujuan klien → Siap disebar (atas nama klien, wajib catatan)
  | "back_to_processing" // Menunggu persetujuan klien → Diproses (klien minta revisi)
  | "cancel"; //            Draf/Diproses → Dibatalkan

/** Status asal → tujuan tiap aksi (subset diagram PRD 4.3). */
export const ADMIN_ACTIONS: Record<AdminOrderAction, { from: readonly OrderStatus[]; to: OrderStatus }> = {
  approve: { from: ["awaiting_verification"], to: "processing" },
  request_revision: { from: ["awaiting_verification"], to: "needs_revision" },
  reject: { from: ["awaiting_verification"], to: "rejected" },
  send_preview: { from: ["processing"], to: "awaiting_client_approval" },
  record_client_approval: { from: ["awaiting_client_approval"], to: "ready_to_send" },
  back_to_processing: { from: ["awaiting_client_approval"], to: "processing" },
  cancel: { from: ["draft", "processing"], to: "cancelled" },
};

export const ACTION_TARGET = Object.fromEntries(
  Object.entries(ADMIN_ACTIONS).map(([k, v]) => [k, v.to]),
) as Record<AdminOrderAction, OrderStatus>;

function allowed(status: OrderStatus, action: AdminOrderAction) {
  const a = ADMIN_ACTIONS[action];
  return a.from.includes(status) && canTransitionOrder(status, a.to);
}

export function availableAdminActions(order: Pick<Order, "status">): AdminOrderAction[] {
  return (Object.keys(ADMIN_ACTIONS) as AdminOrderAction[]).filter((a) => allowed(order.status, a));
}

export type GuardResult = { ok: true } | { ok: false; reason: string };

export type StoppedBy = "client" | "vendor";

/** Aturan tambahan di luar diagram (PRD 4.4, 7.1). */
export function guardAdminAction(order: Order, action: AdminOrderAction, note: string, stoppedBy?: StoppedBy): GuardResult {
  if (!allowed(order.status, action)) {
    return { ok: false, reason: "Aksi ini tidak berlaku untuk status pesanan saat ini." };
  }
  if (action === "cancel") {
    if (!stoppedBy) return { ok: false, reason: "Pilih siapa yang membatalkan pesanan." };
    if (note.trim().length < 5) return { ok: false, reason: "Alasan pembatalan wajib diisi." };
  }
  if ((action === "request_revision" || action === "reject") && note.trim().length < 5) {
    return {
      ok: false,
      reason: action === "reject" ? "Alasan penolakan wajib diisi." : "Catatan revisi wajib diisi.",
    };
  }
  if (action === "record_client_approval" && note.trim().length < 5) {
    return { ok: false, reason: "Tuliskan bagaimana klien menyampaikan persetujuannya." };
  }
  if (action === "approve" && order.paymentStatus === "unpaid") {
    // PRD 4.3: klien membayar DP dulu, baru admin memverifikasi pesanan.
    return { ok: false, reason: "DP belum terverifikasi. Verifikasi pembayaran DP terlebih dahulu." };
  }
  return { ok: true };
}

/**
 * Nasib DP saat pesanan dihentikan (keputusan founder 2026-12-03):
 * - belum ada DP terverifikasi → tidak ada yang perlu diputuskan;
 * - dibatalkan klien → hangus (PRD 4.4, F-PAY-09);
 * - ditolak admin atau dibatalkan pihak Digivit → perlu ditinjau (tidak otomatis hangus).
 */
export function dpResolutionOnStop(
  order: Pick<Order, "paymentStatus">,
  action: Extract<AdminOrderAction, "reject" | "cancel">,
  stoppedBy: StoppedBy,
): DpResolution | null {
  if (order.paymentStatus === "unpaid") return null;
  if (action === "cancel" && stoppedBy === "client") return "forfeited";
  return "needs_review";
}

/**
 * Tinjauan DP oleh admin. Kebijakan founder: dikembalikan penuh bila penolakan bukan
 * kesalahan klien; hangus hanya dengan alasan tertulis (kesalahan/pembatalan klien).
 */
export function guardDpReview(order: Pick<Order, "dpResolution">, decision: "refund" | "forfeit", note: string): GuardResult {
  if (order.dpResolution !== "needs_review") return { ok: false, reason: "DP pesanan ini tidak sedang menunggu tinjauan." };
  if (decision === "forfeit" && note.trim().length < 5) {
    return { ok: false, reason: "Tuliskan alasan DP hangus (kesalahan atau pembatalan dari pihak klien)." };
  }
  return { ok: true };
}

/**
 * Broadcast hanya untuk pesanan "Siap disebar" dengan DP terverifikasi (PRD US-A15, CLAUDE.md).
 * Status "Disebar" tetap boleh untuk kirim ulang / kirim susulan.
 */
export function broadcastEligibility(order: Pick<Order, "status" | "paymentStatus"> | null): GuardResult {
  if (!order) return { ok: false, reason: "Acara ini tidak terhubung ke pesanan." };
  if (order.paymentStatus === "unpaid") return { ok: false, reason: "DP pesanan belum terverifikasi." };
  if (order.status !== "ready_to_send" && order.status !== "sent") {
    return {
      ok: false,
      reason: "Pesanan belum berstatus Siap Disebar. Klien perlu menyetujui pratinjau undangan terlebih dahulu.",
    };
  }
  return { ok: true };
}

/** PRD F-ORD-03: DGV-YYMM-NNNN [Asumsi format]. */
export function formatOrderNumber(date: Date, seq: number) {
  const yy = String(date.getUTCFullYear()).slice(2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `DGV-${yy}${mm}-${String(seq).padStart(4, "0")}`;
}
