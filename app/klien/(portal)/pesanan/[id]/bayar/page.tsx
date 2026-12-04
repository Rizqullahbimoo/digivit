import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { DemoTag } from "@/components/admin/page-header";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { PaymentPanel } from "@/components/client/payment-panel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClientOrder, getVendorContact } from "@/lib/data/client-repo";
import { computeRemaining } from "@/lib/domain/payments";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { getPaymentGateway } from "@/lib/payments/gateway";

export const metadata: Metadata = { title: "Pembayaran" };

export default async function ClientPayPage({ params }: PageProps<"/klien/pesanan/[id]/bayar">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/bayar`);
  const d = await getClientOrder(me.id, id);
  if (!d) notFound();
  const { order, payments, invoices } = d;
  const tz = order.eventDetails.timezone;
  const when = (iso: string) => `${formatDate(new Date(iso), tz)}, ${formatTime(new Date(iso), tz)}`;
  const stopped = ["cancelled", "rejected", "expired"].includes(order.status);
  // Tagihan yang perlu dibayar: DP dulu, lalu pelunasan. Bila semua lunas, tampilkan yang terakhir.
  const bill =
    payments.find((p) => p.type === "dp" && p.status !== "paid" && p.status !== "expired") ??
    payments.find((p) => p.type === "settlement" && p.status !== "paid" && p.status !== "expired") ??
    payments.at(-1);
  const contact = await getVendorContact();
  const gw = getPaymentGateway();
  // DEMO: QR contoh berisi teks penanda, BUKAN payload QRIS asli. QR merchant asli dipasang di Tahap 6.
  const qris = await QRCode.toDataURL(`DEMO-QRIS-DIGIVIT-${order.orderNumber}-${bill?.amount ?? 0}`, { margin: 1, width: 384, errorCorrectionLevel: "M" });
  const invoice = bill ? invoices.find((i) => i.paymentId === bill.id) : null;

  return (
    <ClientPage narrow>
      <ClientHeader
        back={{ href: `/klien/pesanan/${order.id}`, label: "Detail pesanan" }}
        eyebrow={<span className="text-caption font-semibold text-fg-muted">{order.orderNumber}</span>}
        title={bill?.type === "settlement" ? "Pembayaran Pelunasan" : "Pembayaran DP"}
        description={order.eventDetails.name}
      />

      {order.status === "results_held" ? (
        <Banner tone="info" title="Data kehadiran Anda sudah siap.">
          Silakan selesaikan pelunasan untuk membuka daftar hadir dan laporan acara.
        </Banner>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Invoice {bill?.type === "settlement" ? "pelunasan" : "DP"}</CardTitle>
          {invoice ? (
            <CardDescription>
              {invoice.invoiceNumber} ·{" "}
              <a href={`/klien/invoice/${invoice.id}`} target="_blank" rel="noopener" className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-2">
                Unduh PDF
              </a>
            </CardDescription>
          ) : null}
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-2 text-body-sm">
            <Row label={`Total harga (${order.packageSnapshot.name})`} value={formatRupiah(order.totalAmount)} />
            <Row label="DP 50%" value={formatRupiah(order.dpAmount)} />
            <Row label="Sisa pembayaran" value={formatRupiah(computeRemaining(order))} />
            {bill ? (
              <div className="mt-2 flex items-end justify-between gap-3 rounded-card bg-gray-50 p-4">
                <div>
                  <dt className="text-body-sm font-semibold text-fg">Dibayar sekarang</dt>
                  <p className="text-caption text-fg-muted">Jatuh tempo {when(bill.dueAt)}</p>
                </div>
                <dd className="text-h3 font-semibold tabular-nums text-navy-900">{formatRupiah(bill.amount)}</dd>
              </div>
            ) : null}
          </dl>
        </CardContent>
      </Card>

      {stopped || !bill ? (
        <Banner tone="warning" title="Pembayaran tidak tersedia">
          Pesanan ini sudah tidak aktif. <Link href="/klien" className="font-semibold underline underline-offset-2">Kembali ke beranda</Link>
        </Banner>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Bayar {gw.isSimulation ? <DemoTag /> : null}
            </CardTitle>
            {bill.type === "dp" ? <CardDescription>DP tidak dikembalikan apabila klien membatalkan pesanan.</CardDescription> : null}
          </CardHeader>
          <CardContent>
            <PaymentPanel
              bill={{ id: bill.id, type: bill.type, amount: bill.amount, amountLabel: formatRupiah(bill.amount), status: bill.status, rejectionReason: bill.rejectionReason, dueLabel: when(bill.dueAt) }}
              qrisDataUrl={qris}
              merchant={contact.qrisMerchantName}
              needsTerms={bill.type === "dp"}
              gatewayLabel={gw.isSimulation ? "Simulasi kartu, VA, e-wallet (DEMO)" : "Kartu, transfer bank (VA), e-wallet"}
            />
          </CardContent>
        </Card>
      )}
    </ClientPage>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="tabular-nums text-fg">{value}</dd>
    </div>
  );
}
