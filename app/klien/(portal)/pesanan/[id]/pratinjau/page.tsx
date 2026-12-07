import { CheckCircle2, LayoutTemplate } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { PreviewDecision, PreviewSwitcher } from "@/components/client/preview-approval";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClientOrder, getVendorContact } from "@/lib/data/client-repo";
import { musicMeta } from "@/lib/data/invitation-music";
import { guestQrSvg } from "@/lib/data/invitation-repo";
import { buildInvitationView } from "@/templates/undangan/_shared/build";
import { previewRevisionsLeft } from "@/lib/domain/client-portal";
import { waMeLink } from "@/lib/domain/phone";
import { getTemplate, TEMPLATE_CATEGORY_LABEL } from "@/lib/domain/templates";
import { formatDate, formatTime } from "@/lib/format";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Pratinjau Undangan" };

async function clientMusic(musicId: string | null) {
  const m = await readAs(SERVICE_READER, () => musicMeta(musicId));
  return m ? { ...m, src: `/klien/musik/${m.id}` } : null;
}

export default async function ClientPreviewPage({ params }: PageProps<"/klien/pesanan/[id]/pratinjau">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/pratinjau`);
  const d = await getClientOrder(me.id, id);
  if (!d) notFound();
  const { order, invitation } = d;
  const tz = order.eventDetails.timezone;
  const when = (iso: string) => `${formatDate(new Date(iso), tz)}, ${formatTime(new Date(iso), tz)}`;
  const tpl = getTemplate(invitation?.templateId ?? order.requestedTemplateId ?? "elegant-classic");
  const contact = await getVendorContact();
  const deciding = order.status === "awaiting_client_approval";
  const left = previewRevisionsLeft(order);

  return (
    <ClientPage>
      <ClientHeader
        back={{ href: `/klien/pesanan/${order.id}`, label: "Detail pesanan" }}
        eyebrow={<span className="text-caption font-semibold text-fg-muted">{order.orderNumber}</span>}
        title="Pratinjau Undangan"
        description="Periksa nama, tanggal, lokasi, dan teks undangan seperti yang akan dilihat tamu."
      />
      {!invitation ? (
        <Card>
          <EmptyState icon={<LayoutTemplate />} title="Pratinjau belum tersedia" description="Tim Digivit sedang menyiapkan undangan Anda. Kami kabari saat pratinjau siap ditinjau." />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <PreviewSwitcher
            view={buildInvitationView({
              mode: "preview",
              templateId: invitation.templateId,
              content: invitation.content,
              event: { ...order.eventDetails, clientName: me.name },
              rsvpDeadline: invitation.rsvpDeadline,
              photoUrl: (pid) => `/klien/foto/${pid}`,
              musicFile: await clientMusic(invitation.content.musicId),
              guest: { name: "Bapak/Ibu Contoh Tamu", code: "", maxCompanions: 1 },
              qr: { svg: await guestQrSvg("contohdemo23"), pngUrl: null, demo: true },
            })}
          />
          <div className="flex flex-col gap-4 lg:sticky lg:top-24">
            <Card>
              <CardHeader>
                <CardTitle>{tpl.name}</CardTitle>
                <CardDescription>{tpl.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Badge tone="neutral">{TEMPLATE_CATEGORY_LABEL[tpl.category]}</Badge>
                <Badge tone="neutral">{tpl.mood}</Badge>
              </CardContent>
            </Card>
            {deciding ? (
              <Card>
                <CardHeader>
                  <CardTitle>Keputusan Anda</CardTitle>
                  <CardDescription>Undangan tidak dikirim ke tamu sebelum Anda menyetujui pratinjau ini.</CardDescription>
                </CardHeader>
                <CardContent>
                  <PreviewDecision orderId={order.id} revisionsLeft={left} contactLink={waMeLink(contact.whatsapp, `Halo Digivit, saya ingin mengubah undangan pesanan ${order.orderNumber}.`)} />
                </CardContent>
              </Card>
            ) : order.previewApprovedAt ? (
              <Banner tone="success" icon={<CheckCircle2 />} title="Pratinjau sudah disetujui">
                Disetujui {when(order.previewApprovedAt)}. Perubahan berikutnya melalui admin Digivit.
              </Banner>
            ) : (
              <Banner tone="info">Pratinjau sedang diperbarui tim Digivit{order.previewRevisionCount ? ` (revisi ke-${order.previewRevisionCount})` : ""}. Kami kabari saat siap ditinjau kembali.</Banner>
            )}
          </div>
        </div>
      )}
    </ClientPage>
  );
}
