import type { Metadata } from "next";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { PaymentsBoard } from "@/components/admin/payments-board";
import { listOrders, listPayments } from "@/lib/data/repo";

export const metadata: Metadata = { title: "Pembayaran" };

export default async function PaymentsPage({ searchParams }: PageProps<"/admin/pembayaran">) {
  const sp = await searchParams;
  const [payments, orders] = await Promise.all([listPayments(), listOrders()]);
  const tab = sp.status === "awaiting_verification" ? "verify" : typeof sp.tab === "string" && ["verify", "near", "all"].includes(sp.tab) ? (sp.tab as "verify" | "near" | "all") : "verify";
  return (
    <AdminPage>
      <PageHeader
        title="Pembayaran"
        eyebrow={<DemoTag />}
        description="Pembayaran Midtrans terverifikasi otomatis lewat webhook bertanda tangan valid. QRIS statis diverifikasi manual oleh admin dan tercatat di log."
      />
      <PaymentsBoard payments={payments} nearOrders={orders.filter((o) => o.unpaidNearEvent)} initialTab={tab} />
    </AdminPage>
  );
}
