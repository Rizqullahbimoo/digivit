import type { Metadata } from "next";
import { EventIndex } from "@/components/admin/event-index";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Badge, InvitationStatusBadge, OrderStatusBadge } from "@/components/ui/badge";
import { listInvitationOverview } from "@/lib/data/repo";
import { getTemplate } from "@/lib/domain/templates";

export const metadata: Metadata = { title: "Undangan" };

export default async function InvitationsIndexPage() {
  const rows = (await listInvitationOverview()).filter((r) => r.event.status !== "archived").sort((a, z) => a.event.startsAt.localeCompare(z.event.startsAt));
  return (
    <AdminPage>
      <PageHeader title="Undangan" eyebrow={<DemoTag />} description="Status undangan online setiap acara. Persetujuan klien atas pratinjau wajib sebelum broadcast." />
      <EventIndex
        tab="undangan"
        actionLabel="Buka editor"
        items={rows.map((r) => ({
          event: r.event,
          badge: r.invitation ? <InvitationStatusBadge status={r.invitation.status} /> : <Badge>Belum dibuat</Badge>,
          meta: (
            <span className="flex flex-wrap items-center gap-2">
              {r.invitation ? getTemplate(r.invitation.templateId).name : "Template belum dipilih"}
              {r.order ? <OrderStatusBadge status={r.order.status} /> : null}
            </span>
          ),
        }))}
      />
    </AdminPage>
  );
}
