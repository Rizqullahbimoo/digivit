import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoTag } from "@/components/admin/page-header";
import { GatewaySimulator } from "@/components/client/gateway-simulator";
import { ClientPage } from "@/components/client/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { ownedOrder } from "@/lib/data/client-portal";
import { db } from "@/lib/data/mock-db";
import { formatRupiah } from "@/lib/format";
import { getSimulationGateway } from "@/lib/payments/gateway";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Simulasi Payment Gateway (DEMO)" };

/**
 * Pengganti halaman pembayaran gateway selama DEMO (PAYMENT_PROVIDER=mock). Tidak memakai
 * merek Midtrans. Hasil simulasi dikirim sebagai notifikasi bertanda tangan ke jalur webhook.
 */
export default async function GatewaySimulationPage({ params }: PageProps<"/klien/bayar/simulasi/[gid]">) {
  const { gid } = await params;
  const id = decodeURIComponent(gid);
  const me = await requireClient(`/klien/bayar/simulasi/${gid}`);
  if (!getSimulationGateway()) notFound();
  const found = await readAs(SERVICE_READER, () => {
    const d = db();
    const tx = d.gatewayTransactions.find((x) => x.id === id);
    const p = tx ? d.payments.find((x) => x.id === tx.paymentId) : null;
    const order = p ? ownedOrder(me.id, p.orderId) : null;
    return tx && p && order ? { tx, p, order } : null;
  });
  if (!found) notFound();
  const { tx, p, order } = found;

  return (
    <ClientPage narrow>
      <Card className="mx-auto w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>Simulasi Payment Gateway</CardTitle>
            <DemoTag />
          </div>
          <CardDescription>Halaman ini menggantikan halaman pembayaran gateway selama mode DEMO. Tidak ada uang yang ditarik.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <dl className="flex flex-col gap-2 rounded-card bg-gray-50 p-4 text-body-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-fg-muted">ID transaksi</dt>
              <dd className="font-mono text-caption text-fg">{tx.id}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fg-muted">Tagihan</dt>
              <dd className="text-fg">{p.type === "dp" ? "DP" : "Pelunasan"} · {order.orderNumber}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fg-muted">Nominal</dt>
              <dd className="text-h4 font-semibold tabular-nums text-navy-900">{formatRupiah(tx.amount)}</dd>
            </div>
          </dl>
          {tx.status !== "pending" ? (
            <Banner tone={tx.status === "paid" ? "success" : "warning"}>Transaksi ini sudah {tx.status === "paid" ? "dibayar" : "tidak berlaku"}.</Banner>
          ) : (
            <GatewaySimulator gatewayOrderId={tx.id} orderId={order.id} />
          )}
        </CardContent>
      </Card>
    </ClientPage>
  );
}
