import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { CheckinLog } from "@/components/admin/checkin-log";
import { AdminPage } from "@/components/admin/page-header";
import { getEventBundle } from "@/lib/data/repo";

export const metadata: Metadata = { title: "Check-in Acara" };

export default async function EventCheckinPage({ params }: PageProps<"/admin/acara/[id]/check-in">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const guestById = new Map(b.guests.map((g) => [g.id, g]));
  const usherById = new Map(b.ushers.map((u) => [u.id, u.label]));
  const rows = b.checkins
    .map((c) => {
      const g = guestById.get(c.guestId);
      return { ...c, guestName: g?.name ?? "Tamu dihapus", institution: g?.institution ?? null, source: g?.source ?? "invited", usher: c.usherAccessId ? usherById.get(c.usherAccessId) ?? "Usher" : "Form walk-in", hasPhoto: Boolean(g?.photoPath) };
    })
    .sort((a, z) => z.checkedInAt.localeCompare(a.checkedInAt));
  return (
    <AdminPage>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-h3 text-fg">Log Check-in</h2>
          <p className="text-body-sm text-fg-muted">Semua pemindaian, termasuk scan ganda dan check-in yang dibatalkan. Waktu dari server; data offline ditandai.</p>
        </div>
        <AutoRefresh />
      </div>
      <CheckinLog rows={rows} timezone={b.event.timezone} />
    </AdminPage>
  );
}
