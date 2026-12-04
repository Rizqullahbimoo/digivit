import { processGatewayNotification } from "@/lib/data/client-portal";

/**
 * Webhook notifikasi payment gateway (PRD F-PAY-05). Status pembayaran HANYA berubah di sini
 * (atau verifikasi admin QRIS). Tanda tangan, cek ulang status, idempotensi, dan nominal
 * diperiksa di processGatewayNotification. Selalu 200 untuk notifikasi valid agar tidak diulang.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ message: "Body bukan JSON." }, { status: 400 });
  }
  const out = await processGatewayNotification(body);
  return Response.json({ message: out.message }, { status: out.status });
}
