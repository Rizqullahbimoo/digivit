import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { OrderWizard } from "@/components/client/order-form/order-wizard";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClient } from "@/lib/data/client-portal";
import { getClientOrder, listActivePackages } from "@/lib/data/client-repo";
import { toLocalInput } from "@/lib/domain/dates";
import { fromEventDetails } from "@/lib/domain/order-form";
import { formatPhone } from "@/lib/domain/phone";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Perbaiki Pesanan" };

/** Perlu revisi → klien memperbaiki data (PRD 4.3). Paket terkunci karena invoice sudah terbit. */
export default async function ReviseOrderPage({ params }: PageProps<"/klien/pesanan/[id]/ubah">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}/ubah`);
  const d = await getClientOrder(me.id, id);
  if (!d) notFound();
  const { order, logs } = d;
  const client = (await readAs(SERVICE_READER, () => getClient(me.id)))!;
  if (order.status !== "needs_revision") {
    return (
      <ClientPage narrow>
        <ClientHeader back={{ href: `/klien/pesanan/${id}`, label: "Detail pesanan" }} title="Perbaiki Pesanan" />
        <Banner tone="info" title="Tidak ada yang perlu diperbaiki">
          Data pesanan hanya bisa diubah di sini saat admin meminta perbaikan.
        </Banner>
        <Button asChild variant="secondary" className="w-fit">
          <Link href={`/klien/pesanan/${id}`}>Kembali ke detail pesanan</Link>
        </Button>
      </ClientPage>
    );
  }
  const packages = await listActivePackages();
  const tz = order.eventDetails.timezone;
  const pkgList = packages.some((p) => p.id === order.packageId) ? packages : [...packages, { id: order.packageId, vendorId: "", name: order.packageSnapshot.name, description: "Paket pesanan Anda", maxInvites: order.packageSnapshot.maxInvites, features: order.packageSnapshot.features, price: order.packageSnapshot.price, isActive: false, isRecommended: false, sortOrder: 99 }];
  const adminNote = [...logs].reverse().find((l) => l.actor === "admin" && l.note)?.note ?? null;
  return (
    <ClientPage>
      <ClientHeader back={{ href: `/klien/pesanan/${id}`, label: "Detail pesanan" }} eyebrow={<span className="text-caption font-semibold text-fg-muted">{order.orderNumber}</span>} title="Perbaiki Pesanan" description={order.eventDetails.name} />
      <OrderWizard
        mode="revise"
        orderId={order.id}
        orderNumber={order.orderNumber}
        adminNote={adminNote}
        packages={pkgList}
        guestsEditable={!order.eventId}
        initial={{
          booker: { name: client.name, email: client.email, phone: client.phone ? formatPhone(client.phone) : "", institution: client.institution ?? "" },
          event: fromEventDetails(order.eventDetails, (iso) => toLocalInput(iso, tz)),
          packageId: order.packageId,
          templateId: order.requestedTemplateId ?? "",
          photoIds: [],
          cultureId: order.requestedCultureId ?? "",
          music: order.musicRequest ? { wanted: order.musicRequest.wanted, note: order.musicRequest.note } : { wanted: null, note: "" },
          guests: order.draftGuests,
        }}
      />
    </ClientPage>
  );
}
