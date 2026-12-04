import { ClipboardList, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EventWhen } from "@/components/client/order-bits";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireClient } from "@/lib/client-session";
import { getClientHome, type ClientOrderCard } from "@/lib/data/client-repo";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Pesanan Saya" };

export default async function ClientOrdersPage() {
  const me = await requireClient("/klien/pesanan");
  const home = await getClientHome(me.id);
  const empty = !home.active.length && !home.past.length;
  return (
    <ClientPage>
      <ClientHeader
        title="Pesanan Saya"
        description="Semua pesanan undangan dan buku tamu Anda."
        actions={
          <Button asChild>
            <Link href="/klien/pesanan/baru">
              <Plus aria-hidden />
              Pesan Undangan
            </Link>
          </Button>
        }
      />
      {empty ? (
        <Card>
          <EmptyState icon={<ClipboardList />} title="Belum ada pesanan" description="Pesanan yang sudah dikirim akan tampil di sini." />
        </Card>
      ) : null}
      {home.active.length ? <OrderList title="Aktif" orders={home.active} /> : null}
      {home.past.length ? <OrderList title="Selesai dan berhenti" orders={home.past} /> : null}
    </ClientPage>
  );
}

function OrderList({ title, orders }: { title: string; orders: ClientOrderCard[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-h4 text-fg">{title}</h2>
      <ul className="flex flex-col gap-3">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/klien/pesanan/${o.id}`} className="focus-ring grid gap-3 rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-floating md:grid-cols-[1fr_auto] md:items-center">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-caption font-semibold text-fg-muted">{o.orderNumber}</span>
                  <OrderStatusBadge status={o.status} />
                  <PaymentStatusBadge status={o.paymentStatus} />
                </div>
                <p className="text-h4 text-fg [overflow-wrap:anywhere]">{o.eventDetails.name}</p>
                <EventWhen ev={o.eventDetails} />
              </div>
              <div className="flex flex-col gap-1 md:items-end md:text-right">
                <p className="text-body-sm text-fg-muted">{o.packageName}</p>
                <p className="font-semibold tabular-nums text-fg">{formatRupiah(o.totalAmount)}</p>
                {o.next ? <p className="text-body-sm font-semibold text-navy-900">{o.next.label}</p> : null}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
