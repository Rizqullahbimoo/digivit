import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BasicQrPage, InvalidGuestLink } from "@/components/guest/basic-qr-page";
import { getGuestInvitation, invitationOgInfo, vendorContact } from "@/lib/data/invitation-repo";
import { InvitationLoading } from "@/templates/undangan/_shared/loading";
import { TemplateView } from "@/templates/undangan/registry";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/**
 * Link pribadi tamu (keputusan founder Tahap 5): undangan lengkap bertemplate dengan nama tamu,
 * RSVP, dan QR. Bila undangan online belum terbit/tidak dipesan, tampil halaman QR sederhana (T1).
 * Tidak diindeks; Open Graph tanpa nama tamu.
 */
export async function generateMetadata({ params }: PageProps<"/g/[kode]">): Promise<Metadata> {
  await connection();
  const { kode } = await params;
  const inv = await getGuestInvitation(kode);
  const robots = { index: false, follow: false };
  if (!inv) return { title: "Undangan", robots };
  if (inv.kind === "basic") return { title: `QR Masuk · ${inv.event.name}`, robots, referrer: "no-referrer" };
  const og = await readAs(SERVICE_READER, () => invitationOgInfo(inv.slug));
  const title = og ? `${og.wedding ? "Undangan Pernikahan" : "Undangan"} ${og.hosts}` : "Undangan";
  const description = og ? `${og.day} · ${og.venue}` : undefined;
  return {
    title,
    description,
    robots,
    referrer: "no-referrer",
    openGraph: { title, description, type: "website", images: [{ url: `/i/${inv.slug}/og`, width: 1200, height: 630 }] },
  };
}

export default function GuestPage({ params }: PageProps<"/g/[kode]">) {
  return (
    <Suspense fallback={<InvitationLoading />}>
      <Guest params={params} />
    </Suspense>
  );
}

async function Guest({ params }: Pick<PageProps<"/g/[kode]">, "params">) {
  await connection();
  const { kode } = await params;
  const inv = await getGuestInvitation(kode);
  if (!inv) return <InvalidGuestLink vendor={await vendorContact()} />;
  if (inv.kind === "basic") return <BasicQrPage guest={inv.guest} event={inv.event} checkin={inv.checkin} qr={inv.qr} />;
  return <TemplateView view={inv.view} />;
}
