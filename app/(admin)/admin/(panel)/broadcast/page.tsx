import type { Metadata } from "next";
import { EventIndex } from "@/components/admin/event-index";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { listBroadcastOverview } from "@/lib/data/repo";
import { broadcastEligibility } from "@/lib/domain/orders";

export const metadata: Metadata = { title: "Broadcast" };

export default async function BroadcastIndexPage() {
  const rows = (await listBroadcastOverview()).filter((r) => r.event.status !== "archived").sort((a, z) => a.event.startsAt.localeCompare(z.event.startsAt));
  return (
    <AdminPage>
      <PageHeader title="Broadcast WhatsApp" eyebrow={<DemoTag />} description="Broadcast hanya untuk pesanan berstatus Siap Disebar dengan DP terverifikasi." />
      <EventIndex
        tab="broadcast"
        actionLabel="Buka broadcast"
        items={rows.map((r) => {
          const ok = broadcastEligibility(r.order).ok;
          return {
            event: r.event,
            badge: r.sent > 0 ? <Badge tone="navy">Sudah disebar</Badge> : ok ? <Badge tone="success">Siap disebar</Badge> : <Badge>Belum bisa dikirim</Badge>,
            meta: (
              <>
                <span className="font-semibold tabular-nums">{r.sent}</span>/{r.total} terkirim
                {r.failed ? <span className="text-danger-fg"> · {r.failed} gagal</span> : null}
              </>
            ),
          };
        })}
      />
    </AdminPage>
  );
}
