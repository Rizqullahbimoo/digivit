import type { EventTimezone } from "@/lib/format";
import type { Order, Payment } from "./types";
import { daysUntil, endOfLocalDay } from "./dates";

/** PRD 4.4: DP = 50% harga paket. Dibulatkan ke rupiah penuh. */
export const DP_PERCENT = 50;

export function computeDp(packagePrice: number) {
  return Math.round((packagePrice * DP_PERCENT) / 100);
}

/** Sisa tagihan = total − DP (add-on, bila kelak ada, sudah masuk total). */
export function computeRemaining(order: Pick<Order, "totalAmount" | "dpAmount">) {
  return Math.max(0, order.totalAmount - order.dpAmount);
}

/**
 * Jatuh tempo pelunasan H-1 dan batas akhir H+1 (PRD 4.4), dihitung sebagai
 * akhir hari kalender di zona waktu acara.
 */
export function settlementDueDates(eventStartsAt: string, tz: EventTimezone) {
  return {
    dueAt: endOfLocalDay(eventStartsAt, tz, -1),
    finalDueAt: endOfLocalDay(eventStartsAt, tz, 1),
  };
}

/** PRD US-A14: pesanan yang acaranya ≤ 3 hari lagi (termasuk lewat) tetapi belum lunas. */
export const UNPAID_WARNING_DAYS = 3;

export function isUnpaidNearEvent(order: Order, now: Date = new Date()) {
  if (order.paymentStatus === "paid") return false;
  if (["cancelled", "rejected", "expired", "draft"].includes(order.status)) return false;
  const d = daysUntil(order.eventDetails.startsAt, order.eventDetails.timezone, now);
  return d <= UNPAID_WARNING_DAYS;
}

/**
 * Status pembayaran pesanan diturunkan dari transaksi yang SUDAH terverifikasi
 * (webhook valid / verifikasi admin), bukan dari klik pengguna.
 */
export function derivePaymentStatus(payments: Payment[]): Order["paymentStatus"] {
  const paid = payments.filter((p) => p.status === "paid");
  if (paid.some((p) => p.type === "settlement")) return "paid";
  if (paid.some((p) => p.type === "dp")) return "dp";
  return "unpaid";
}
