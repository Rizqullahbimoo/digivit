import "server-only";
import { DEMO_GATEWAY_SERVER_KEY } from "@/config/demo";

/**
 * Abstraksi payment gateway (PRD F-PAY-04). Halaman dan logika lain hanya memakai antarmuka
 * ini, sehingga Midtrans bisa dipasang di Tahap 6 tanpa mengubah UI.
 *
 * PAYMENT_PROVIDER:
 * - "mock" (bawaan) — SIMULASI DEMO: halaman bayar tiruan di /klien/bayar/simulasi, notifikasi
 *   dibuat dengan tanda tangan yang sama seperti Midtrans lalu diproses lewat jalur webhook yang sama.
 * - "midtrans" — belum tersambung; sengaja melempar galat agar tidak diam-diam memakai simulasi.
 */

export type GatewayRemoteStatus = {
  order_id: string;
  transaction_status: string;
  status_code: string;
  gross_amount: string;
  fraud_status?: string;
  /** Waktu dana masuk, format Midtrans "YYYY-MM-DD HH:mm:ss" (GMT+7). */
  settlement_time?: string;
  transaction_time?: string;
};

export interface PaymentGateway {
  readonly name: string;
  readonly isSimulation: boolean;
  /** Kunci untuk memverifikasi signature_key notifikasi. */
  readonly serverKey: string;
  createTransaction(p: { orderId: string; amount: number; customer: { name: string; email: string; phone: string } }): Promise<{ redirectUrl: string }>;
  /** Cek ulang status ke API gateway (jangan percaya isi notifikasi saja). */
  getStatus(orderId: string): Promise<GatewayRemoteStatus | null>;
}

/* ------------------------------- Simulasi DEMO ------------------------------- */

const g = globalThis as typeof globalThis & { __digivitMockGateway?: Map<string, GatewayRemoteStatus> };
const remote = () => (g.__digivitMockGateway ??= new Map());

class MockGateway implements PaymentGateway {
  readonly name = "Simulasi payment gateway (DEMO)";
  readonly isSimulation = true;
  readonly serverKey = process.env.MIDTRANS_SERVER_KEY || DEMO_GATEWAY_SERVER_KEY;

  async createTransaction(p: { orderId: string; amount: number }) {
    remote().set(p.orderId, { order_id: p.orderId, transaction_status: "pending", status_code: "201", gross_amount: `${p.amount}.00` });
    return { redirectUrl: `/klien/bayar/simulasi/${encodeURIComponent(p.orderId)}` };
  }

  async getStatus(orderId: string) {
    return remote().get(orderId) ?? null;
  }

  /** Hanya simulasi: mengubah status "di sisi gateway" seolah klien membayar / transaksi habis. */
  simulate(orderId: string, outcome: "settlement" | "expire") {
    const r = remote().get(orderId);
    if (!r) return null;
    r.transaction_status = outcome;
    r.status_code = outcome === "settlement" ? "200" : "407";
    if (outcome === "settlement") r.settlement_time = midtransTime(new Date());
    return r;
  }
}

/** Format waktu Midtrans: "YYYY-MM-DD HH:mm:ss" di GMT+7. */
function midtransTime(d: Date) {
  return new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
}

let instance: PaymentGateway | null = null;

export function getPaymentGateway(): PaymentGateway {
  if (instance) return instance;
  const provider = process.env.PAYMENT_PROVIDER ?? "mock";
  if (provider === "midtrans") {
    throw new Error("Midtrans belum tersambung (Tahap 6). Gunakan PAYMENT_PROVIDER=mock untuk simulasi.");
  }
  instance = new MockGateway();
  return instance;
}

export function getSimulationGateway(): MockGateway | null {
  const gw = getPaymentGateway();
  return gw instanceof MockGateway ? gw : null;
}
