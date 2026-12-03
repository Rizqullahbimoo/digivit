import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDangerZone } from "@/components/admin/event-danger-zone";
import { EventForm } from "@/components/admin/event-form";
import { AdminPage } from "@/components/admin/page-header";
import { getEventHeader } from "@/lib/data/repo";
import { toLocalInput } from "@/lib/domain/dates";
import { formatPhone } from "@/lib/domain/phone";

export const metadata: Metadata = { title: "Edit Acara" };

export default async function EditEventPage({ params }: PageProps<"/admin/acara/[id]/edit">) {
  const { id } = await params;
  const h = await getEventHeader(id);
  if (!h) notFound();
  const e = h.event;
  return (
    <AdminPage className="max-w-4xl">
      <h2 className="text-h3 text-fg">Edit Detail Acara</h2>
      <EventForm
        eventId={e.id}
        fromOrder={Boolean(e.orderId)}
        initial={{
          name: e.name,
          type: e.type,
          timezone: e.timezone,
          startsAtLocal: toLocalInput(e.startsAt, e.timezone),
          endsAtLocal: e.endsAt ? toLocalInput(e.endsAt, e.timezone) : "",
          venueName: e.venueName,
          venueAddress: e.venueAddress,
          mapUrl: e.mapUrl,
          clientName: e.clientName,
          clientContact: e.clientContact ? formatPhone(e.clientContact) : "",
          defaultCompanions: e.settings.defaultCompanions,
          walkinPhotoRequired: e.settings.walkinPhotoRequired,
          selfWalkinEnabled: e.settings.selfWalkinEnabled,
        }}
      />
      <EventDangerZone eventId={e.id} name={e.name} status={e.status} fromOrder={Boolean(e.orderId)} />
    </AdminPage>
  );
}
