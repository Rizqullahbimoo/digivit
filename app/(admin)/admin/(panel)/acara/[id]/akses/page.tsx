import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessManager } from "@/components/admin/access-manager";
import { AdminPage } from "@/components/admin/page-header";
import { getEventBundle, getRequestTime } from "@/lib/data/repo";
import { formatDate, formatTime } from "@/lib/format";
import { clientLink, usherLink, walkinLink } from "@/lib/links";

export const metadata: Metadata = { title: "Akses Usher & Klien" };

export default async function EventAccessPage({ params }: PageProps<"/admin/acara/[id]/akses">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const e = b.event;
  const fmt = (iso: string) => `${formatDate(new Date(iso), e.timezone)}, ${formatTime(new Date(iso), e.timezone)}`;
  const now = await getRequestTime();
  return (
    <AdminPage>
      <div>
        <h2 className="text-h3 text-fg">Tim Usher & Akses Klien</h2>
        <p className="text-body-sm text-fg-muted">Usher masuk dengan link + PIN, hanya untuk acara ini. Klien memantau lewat link lihat-saja.</p>
      </div>
      <AccessManager
        eventId={e.id}
        ushers={b.ushers
          .map((u) => ({
            id: u.id,
            label: u.label,
            link: usherLink(u.token),
            validLabel: `${fmt(u.validFrom)} – ${fmt(u.validUntil)}`,
            state: u.revokedAt ? ("revoked" as const) : Date.parse(u.validUntil) < now ? ("expired" as const) : Date.parse(u.validFrom) > now ? ("scheduled" as const) : ("active" as const),
            revokedLabel: u.revokedAt ? fmt(u.revokedAt) : null,
            scans: b.checkins.filter((c) => c.usherAccessId === u.id).length,
          }))
          .reverse()}
        client={(() => {
          const c = b.clientAccess.find((x) => !x.revokedAt);
          return c ? { id: c.id, link: clientLink(c.token), canDownload: c.canDownload, hidePhone: c.hidePhone, createdLabel: fmt(c.createdAt) } : null;
        })()}
        resultsLocked={Boolean(b.order?.resultsLocked)}
        walkin={{ enabled: e.settings.selfWalkinEnabled, link: walkinLink(e.walkinToken), kioskLink: `${walkinLink(e.walkinToken)}?kiosk=1` }}
      />
    </AdminPage>
  );
}
