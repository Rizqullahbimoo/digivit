import { createHash, timingSafeEqual } from "node:crypto";
import type { GatewayTransaction } from "./types";

/**
 * Aturan notifikasi payment gateway (skill midtrans-payment). Murni & dites.
 * Status tagihan hanya berubah dari notifikasi yang tanda tangannya valid DAN
 * dikonfirmasi ulang ke API gateway — tidak pernah dari browser.
 */

export type GatewayNotification = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
};

/** signature_key = SHA512(order_id + status_code + gross_amount + server_key). */
export function gatewaySignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string) {
  return createHash("sha512").update(`${orderId}${statusCode}${grossAmount}${serverKey}`).digest("hex");
}

export function isValidSignature(n: Pick<GatewayNotification, "order_id" | "status_code" | "gross_amount" | "signature_key">, serverKey: string) {
  if (typeof n.signature_key !== "string" || !/^[0-9a-f]{128}$/i.test(n.signature_key)) return false;
  const expected = Buffer.from(gatewaySignature(n.order_id, n.status_code, n.gross_amount, serverKey), "hex");
  const actual = Buffer.from(n.signature_key, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Pemetaan status Midtrans → status transaksi Digivit. */
export function mapGatewayStatus(transactionStatus: string, fraudStatus?: string): GatewayTransaction["status"] {
  switch (transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      return !fraudStatus || fraudStatus === "accept" ? "paid" : "pending";
    case "expire":
      return "expired";
    case "cancel":
    case "deny":
    case "failure":
      return "failed";
    default:
      return "pending";
  }
}

/** Nominal harus persis sama dengan tagihan di server ("150000.00" ≡ 150000). */
export function amountMatches(grossAmount: string, expected: number) {
  const n = Number(grossAmount);
  return Number.isFinite(n) && Math.round(n) === expected && Math.abs(n - expected) < 0.005;
}

/**
 * Waktu bayar dari gateway (settlement_time, cadangan transaction_time) → ISO UTC.
 * Midtrans memakai "YYYY-MM-DD HH:mm:ss" di GMT+7. Format tak dikenal → null (pakai waktu server).
 */
export function gatewayPaidAt(r: { settlement_time?: string; transaction_time?: string }): string | null {
  const raw = r.settlement_time || r.transaction_time;
  const m = raw ? /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(raw.trim()) : null;
  if (!m) return null;
  const ms = Date.parse(`${m[1]}T${m[2]}+07:00`);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

/** Kunci idempoten: notifikasi yang sama (order_id + status) hanya diproses sekali. */
export function notificationKey(n: Pick<GatewayNotification, "order_id" | "transaction_status">) {
  return `${n.order_id}:${n.transaction_status}`;
}

/** order_id gateway per tagihan & percobaan, mis. DGV-2612-0001-DP-2. */
export function gatewayOrderId(orderNumber: string, type: "dp" | "settlement", attempt: number) {
  return `${orderNumber}-${type === "dp" ? "DP" : "PL"}-${attempt}`;
}
