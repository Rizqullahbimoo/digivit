import type { Metadata } from "next";
import { EventIndex } from "@/components/admin/event-index";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { listEvents } from "@/lib/data/repo";

export const metadata: Metadata = { title: "Tamu" };

export default async function GuestsIndexPage() {
  const events = (await listEvents()).filter((e) => e.status !== "archived");
  return (
    <AdminPage>
      <PageHeader title="Tamu" eyebrow={<DemoTag />} description="Daftar tamu dikelola per acara agar data tiap acara tetap terpisah. Pilih acara." />
      <EventIndex
        tab="tamu"
        actionLabel="Kelola tamu"
        items={events.map((e) => ({
          event: e,
          meta: (
            <>
              <span className="font-semibold tabular-nums">{e.stats.invited}</span> undangan · <span className="font-semibold tabular-nums">{e.stats.walkin}</span> walk-in ·{" "}
              <span className="font-semibold tabular-nums">{e.stats.rsvpPending}</span> belum RSVP
            </>
          ),
        }))}
      />
    </AdminPage>
  );
}
