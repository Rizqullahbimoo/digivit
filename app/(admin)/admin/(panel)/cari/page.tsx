import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage, PageHeader } from "@/components/admin/page-header";
import { OrderStatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getEventBundle, listEvents, listOrders } from "@/lib/data/repo";
import { formatPhone } from "@/lib/domain/phone";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Pencarian" };

export default async function SearchPage({ searchParams }: PageProps<"/admin/cari">) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80);
  const needle = q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  const [orders, events] = await Promise.all([listOrders(), listEvents()]);
  const orderHits = needle ? orders.filter((o) => `${o.orderNumber} ${o.client.name} ${o.eventDetails.name}`.toLowerCase().includes(needle)).slice(0, 10) : [];
  const eventHits = needle ? events.filter((e) => `${e.name} ${e.clientName} ${e.venueName}`.toLowerCase().includes(needle)).slice(0, 10) : [];
  const guestHits: { id: string; name: string; sub: string; eventId: string; eventName: string }[] = [];
  if (needle.length >= 2) {
    for (const e of events) {
      const b = await getEventBundle(e.id);
      for (const g of b?.guests ?? []) {
        const phoneHit = digits.length >= 4 && (g.phone ?? "").includes(digits.replace(/^0/, ""));
        if (g.name.toLowerCase().includes(needle) || (g.institution ?? "").toLowerCase().includes(needle) || phoneHit) {
          guestHits.push({ id: g.id, name: g.name, sub: [g.institution, g.phone ? formatPhone(g.phone) : null].filter(Boolean).join(" · "), eventId: e.id, eventName: e.name });
        }
        if (guestHits.length >= 20) break;
      }
    }
  }
  const total = orderHits.length + eventHits.length + guestHits.length;
  return (
    <AdminPage>
      <PageHeader title={q ? `Hasil untuk “${q}”` : "Pencarian"} description="Cari nomor pesanan, nama acara, klien, nama tamu, instansi, atau nomor WhatsApp." />
      {!q || total === 0 ? (
        <Card>
          <EmptyState icon={<SearchX />} title={q ? "Tidak ada hasil" : "Ketik kata kunci"} description={q ? "Periksa ejaan atau coba kata kunci lain." : "Gunakan kotak pencarian di bagian atas."} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <ResultCard title={`Pesanan (${orderHits.length})`}>
            {orderHits.map((o) => (
              <Link key={o.id} href={`/admin/pesanan/${o.id}`} className="focus-ring flex min-h-11 flex-col gap-1 rounded-button px-2 py-2 hover:bg-gray-50">
                <span className="flex items-center justify-between gap-2 font-semibold text-navy-900">
                  {o.orderNumber}
                  <OrderStatusBadge status={o.status} />
                </span>
                <span className="text-caption text-fg-muted">{o.eventDetails.name}</span>
              </Link>
            ))}
          </ResultCard>
          <ResultCard title={`Acara (${eventHits.length})`}>
            {eventHits.map((e) => (
              <Link key={e.id} href={`/admin/acara/${e.id}`} className="focus-ring flex min-h-11 flex-col gap-1 rounded-button px-2 py-2 hover:bg-gray-50">
                <span className="font-semibold text-navy-900">{e.name}</span>
                <span className="text-caption text-fg-muted">{formatDate(new Date(e.startsAt), e.timezone)} · {e.venueName}</span>
              </Link>
            ))}
          </ResultCard>
          <ResultCard title={`Tamu (${guestHits.length}${guestHits.length >= 20 ? "+" : ""})`}>
            {guestHits.map((g) => (
              <Link key={g.id} href={`/admin/acara/${g.eventId}/tamu`} className="focus-ring flex min-h-11 flex-col gap-1 rounded-button px-2 py-2 hover:bg-gray-50">
                <span className="font-semibold text-navy-900">{g.name}</span>
                <span className="text-caption text-fg-muted">{[g.sub, g.eventName].filter(Boolean).join(" · ")}</span>
              </Link>
            ))}
          </ResultCard>
        </div>
      )}
    </AdminPage>
  );
}

function ResultCard({ title, children }: { title: string; children: React.ReactNode }) {
  const empty = Array.isArray(children) && children.length === 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col">{empty ? <p className="text-body-sm text-fg-muted">Tidak ada.</p> : children}</CardContent>
    </Card>
  );
}
