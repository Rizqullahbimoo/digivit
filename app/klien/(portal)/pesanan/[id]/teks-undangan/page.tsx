import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { WaTextEditor } from "@/components/client/send/wa-text-editor";
import { WaTextStatusBadge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClientWaText } from "@/lib/data/send-queue-repo";
import { APP_HOST } from "@/lib/links";

export const metadata: Metadata = { title: "Teks Undangan WhatsApp" };

/** C12: klien memilih teks bawaan, menyunting dengan kotak data, melihat pratinjau, lalu mengirim ke admin. */
export default async function ClientWaTextPage({ params }: PageProps<"/klien/pesanan/[id]/teks-undangan">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/teks-undangan`);
  const d = await getClientWaText(me.id, id);
  if (!d) notFound();
  return (
    <ClientPage>
      <ClientHeader
        back={{ href: `/klien/pesanan/${d.order.id}`, label: "Detail pesanan" }}
        eyebrow={
          <>
            <span className="text-caption font-semibold text-fg-muted">{d.order.orderNumber}</span>
            <WaTextStatusBadge status={d.wa.status} />
          </>
        }
        title="Teks Undangan WhatsApp"
        description="Pesan ini dikirim tim Digivit dari nomor WhatsApp Anda ke setiap tamu, lengkap dengan link undangan pribadi."
      />
      {!d.hasEvent ? (
        <Banner tone="info" title="Belum bisa dipilih">
          Teks undangan bisa dipilih setelah pesanan disetujui admin dan acara dibuat.
        </Banner>
      ) : (
        <>
          {d.wa.status === "changes_requested" && d.wa.note ? (
            <Banner tone="warning" title="Admin meminta perubahan">
              {d.wa.note}
            </Banner>
          ) : null}
          {d.wa.status === "submitted" ? <Banner tone="info">Teks sudah dikirim dan menunggu persetujuan admin. Anda masih bisa mengubahnya sebelum disetujui.</Banner> : null}
          {d.wa.status === "approved" ? <Banner tone="success">Teks sudah disetujui dan dikunci. Hubungi admin bila perlu perubahan.</Banner> : null}
          <WaTextEditor
            orderId={d.order.id}
            initial={{ templateId: d.wa.templateId, text: d.wa.text }}
            templates={d.templates}
            previewGuests={d.previewGuests}
            sampleVars={d.sampleVars}
            appHost={APP_HOST}
            editable={d.editable}
            noticeOpening={d.noticeOpening}
          />
        </>
      )}
    </ClientPage>
  );
}
