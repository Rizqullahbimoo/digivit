import { Send } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { SelfSend } from "@/components/client/send/self-send";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireClient } from "@/lib/client-session";
import { getClientSelfSend } from "@/lib/data/send-queue-repo";

export const metadata: Metadata = { title: "Kirim Undangan Sendiri" };

/** C13: klien mengirim sendiri dari HP (bila admin mengaktifkan dan memindahkan tamu ke klien). */
export default async function ClientSelfSendPage({ params }: PageProps<"/klien/pesanan/[id]/kirim">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/kirim`);
  const d = await getClientSelfSend(me.id, id);
  if (!d) notFound();
  return (
    <ClientPage>
      <ClientHeader
        back={{ href: `/klien/pesanan/${d.order.id}`, label: "Detail pesanan" }}
        eyebrow={<span className="text-caption font-semibold text-fg-muted">{d.order.orderNumber}</span>}
        title="Kirim Undangan Sendiri"
        description="Kirim undangan dari WhatsApp di HP Anda, satu per satu. Pesan dan link pribadi setiap tamu sudah disiapkan."
      />
      {d.active ? (
        <SelfSend data={d} />
      ) : (
        <Card>
          <EmptyState icon={<Send />} title="Kirim sendiri belum aktif" description="Tim Digivit yang mengirim undangan Anda. Hubungi admin bila ingin mengirim sendiri sebagian undangan." />
        </Card>
      )}
    </ClientPage>
  );
}
