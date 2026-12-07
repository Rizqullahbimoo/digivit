import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitationEditor } from "@/components/admin/invitation-editor";
import { AdminPage } from "@/components/admin/page-header";
import { listEventMusic } from "@/lib/data/invitation-music";
import { readAs } from "@/lib/data/unit";
import { requireAdmin } from "@/lib/auth";
import { guestQrSvg } from "@/lib/data/invitation-repo";
import { getEventBundle } from "@/lib/data/repo";
import { publicInvitationLink } from "@/lib/links";
import { toLocalInput } from "@/lib/domain/dates";
import { TEMPLATES } from "@/lib/domain/templates";

export const metadata: Metadata = { title: "Undangan Acara" };

export default async function EventInvitationPage({ params }: PageProps<"/admin/acara/[id]/undangan">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const e = b.event;
  const musicFiles = await readAs(await requireAdmin(), () => listEventMusic(e.id));
  const inv = b.invitation;
  const sample = b.guests.find((g) => g.source === "invited")?.name ?? "Nama Tamu";
  return (
    <AdminPage>
      <div>
        <h2 className="text-h3 text-fg">Undangan Online</h2>
        <p className="text-body-sm text-fg-muted">Template bersifat tetap. Admin mengisi teks, jadwal, foto dari pesanan, dan memilih warna yang disediakan template; tidak ada editor bebas.</p>
      </div>
      <InvitationEditor
        eventId={e.id}
        timezone={e.timezone}
        templates={TEMPLATES}
        status={inv?.status ?? "draft"}
        requestedTemplateId={b.order?.requestedTemplateId ?? null}
        orderStatus={b.order?.status ?? null}
        sampleGuest={sample}
        venue={{ name: e.venueName, address: e.venueAddress, mapUrl: e.mapUrl }}
        event={{ name: e.name, clientName: e.clientName, type: e.type, startsAt: e.startsAt }}
        photoIds={b.orderPhotoIds}
        publicLink={inv?.slug ? publicInvitationLink(inv.slug) : null}
        demoQrSvg={await guestQrSvg("contohdemo23")}
        nowIso={new Date().toISOString()}
        musicFiles={musicFiles}
        musicRequest={b.order?.musicRequest ?? null}
        requestedCultureId={b.order?.requestedCultureId ?? null}
        initial={{
          templateId: inv?.templateId ?? b.order?.requestedTemplateId ?? (e.type === "formal" ? "formal-corporate" : "elegant-classic"),
          paletteId: inv?.content.paletteId ?? "bawaan",
          title: inv?.content.title ?? (e.type === "wedding" ? "The Wedding of" : "Undangan"),
          hosts: inv?.content.hosts ?? e.name,
          greeting: inv?.content.greeting ?? "",
          extraInfo: inv?.content.extraInfo ?? "",
          rsvpDeadlineLocal: inv?.rsvpDeadline ? toLocalInput(inv.rsvpDeadline, e.timezone) : "",
          sessions: (inv?.content.sessions.length ? inv.content.sessions : [{ id: "s1", name: "Acara", startsAt: e.startsAt, place: e.venueName }]).map((s) => ({
            id: s.id,
            name: s.name,
            startsAtLocal: toLocalInput(s.startsAt, e.timezone),
            place: s.place,
          })),
          couple: inv?.content.couple ?? [],
          coverPhotoId: inv?.content.coverPhotoId ?? null,
          galleryPhotoIds: inv?.content.galleryPhotoIds ?? [],
          logoPhotoId: inv?.content.logoPhotoId ?? null,
          musicId: inv?.content.musicId ?? null,
          cultureId: inv?.content.cultureId ?? (b.order?.requestedTemplateId === "adat-nusantara" ? (b.order.requestedCultureId ?? "jawa") : null),
        }}
      />
    </AdminPage>
  );
}
