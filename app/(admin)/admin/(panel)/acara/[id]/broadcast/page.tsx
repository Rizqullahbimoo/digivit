import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BroadcastConsole } from "@/components/admin/broadcast-console";
import { AdminPage } from "@/components/admin/page-header";
import { buildGuestRows, getEventBundle } from "@/lib/data/repo";
import { broadcastEligibility } from "@/lib/domain/orders";
import { formatDate, formatTime } from "@/lib/format";
import { getMessagingService } from "@/lib/messaging";
import { DEFAULT_MESSAGE_TEMPLATE } from "@/lib/messaging/template";
import { guestLink } from "@/lib/links";

export const metadata: Metadata = { title: "Broadcast Acara" };

export default async function EventBroadcastPage({ params }: PageProps<"/admin/acara/[id]/broadcast">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const e = b.event;
  const start = new Date(e.startsAt);
  const eligibility = broadcastEligibility(b.order);
  const svc = getMessagingService();
  const rows = buildGuestRows(b)
    .filter((g) => g.source === "invited")
    .map((g) => ({ id: g.id, name: g.name, phone: g.phone, link: guestLink(g.code), delivery: g.delivery }));
  const lastBody = [...b.broadcasts].sort((a, z) => z.createdAt.localeCompare(a.createdAt)).find((x) => x.messageBody)?.messageBody;
  return (
    <AdminPage>
      <div>
        <h2 className="text-h3 text-fg">Broadcast WhatsApp</h2>
        <p className="text-body-sm text-fg-muted">Sistem mengirim link pribadi ke setiap tamu bernomor valid. Status per tamu diperbarui dari penyedia pesan.</p>
      </div>
      <BroadcastConsole
        eventId={e.id}
        timezone={e.timezone}
        eventName={e.name}
        eventDateLabel={`${formatDate(start, e.timezone)}, ${formatTime(start, e.timezone)}`}
        eligibility={eligibility.ok ? { ok: true } : { ok: false, reason: eligibility.reason }}
        orderId={b.order?.id ?? null}
        provider={{ name: svc.providerName, isMock: svc.isMock }}
        rows={rows}
        initialBody={lastBody ?? DEFAULT_MESSAGE_TEMPLATE}
        history={b.broadcasts
          .map((x) => ({
            id: x.id,
            status: x.status,
            createdBy: x.createdBy,
            createdLabel: `${formatDate(new Date(x.createdAt), e.timezone)}, ${formatTime(new Date(x.createdAt), e.timezone)}`,
            scheduledLabel: x.scheduledAt ? `${formatDate(new Date(x.scheduledAt), e.timezone)}, ${formatTime(new Date(x.scheduledAt), e.timezone)}` : null,
            count: b.recipients.filter((r) => r.broadcastId === x.id).length,
            failed: b.recipients.filter((r) => r.broadcastId === x.id && r.status === "failed").length,
            createdAt: x.createdAt,
          }))
          .sort((a, z) => z.createdAt.localeCompare(a.createdAt))}
      />
    </AdminPage>
  );
}
