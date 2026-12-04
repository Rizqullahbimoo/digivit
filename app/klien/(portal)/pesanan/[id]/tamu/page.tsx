import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientGuestList } from "@/components/client/guest-list";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { StatCard } from "@/components/ui/card";
import { requireClient } from "@/lib/client-session";
import { getClientGuests } from "@/lib/data/client-repo";

export const metadata: Metadata = { title: "Daftar Tamu" };

export default async function ClientGuestsPage({ params }: PageProps<"/klien/pesanan/[id]/tamu">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/tamu`);
  const data = await getClientGuests(me.id, id);
  if (!data) notFound();
  const s = data.stats;
  return (
    <ClientPage>
      <ClientHeader
        back={{ href: `/klien/pesanan/${id}`, label: "Detail pesanan" }}
        eyebrow={<span className="text-caption font-semibold text-fg-muted">{data.orderNumber}</span>}
        title="Daftar Tamu"
        description={data.eventName}
      />
      {s ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <StatCard label="Total tamu" value={s.invited} />
          <StatCard label="Sudah diundang" value={s.delivery.sent} />
          <StatCard label="RSVP hadir" value={s.rsvpAttending} />
          <StatCard label="Tidak hadir" value={s.rsvpNotAttending} />
          <StatCard label="Belum merespons" value={s.rsvpPending} />
          <StatCard label="Sudah check-in" value={s.checkedIn} />
        </div>
      ) : null}
      <ClientGuestList data={data} exportHref={data.mode === "event" && !data.resultsLocked ? `/klien/ekspor/${id}?format=xlsx` : null} />
    </ClientPage>
  );
}
