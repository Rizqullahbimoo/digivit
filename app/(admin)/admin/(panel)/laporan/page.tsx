import type { Metadata } from "next";
import { EventIndex } from "@/components/admin/event-index";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { listEvents } from "@/lib/data/repo";

export const metadata: Metadata = { title: "Laporan" };

export default async function ReportsIndexPage() {
  const events = (await listEvents()).filter((e) => e.hasStarted).sort((a, z) => z.startsAt.localeCompare(a.startsAt));
  return (
    <AdminPage>
      <PageHeader title="Laporan" eyebrow={<DemoTag />} description="Acara yang sedang atau sudah berlangsung. Buka acara untuk ringkasan dan ekspor Excel/PDF." />
      <EventIndex
        tab="laporan"
        actionLabel="Buka laporan"
        items={events.map((e) => ({
          event: e,
          badge: e.order?.resultsLocked ? <Badge tone="warning">Hasil ditahan</Badge> : null,
          meta: (
            <>
              <span className="font-semibold tabular-nums">{e.stats.checkedIn}</span>/{e.stats.invited} hadir ({e.stats.attendanceRate}%) · {e.stats.walkin} walk-in
            </>
          ),
        }))}
      />
    </AdminPage>
  );
}
