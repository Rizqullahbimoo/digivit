import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicInvitation, invitationOgInfo } from "@/lib/data/invitation-repo";
import { InvitationLoading } from "@/templates/undangan/_shared/loading";
import { TemplateView } from "@/templates/undangan/registry";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** Link undangan umum (keputusan founder Tahap 5): template tanpa nama tamu, tanpa RSVP & QR. */
export async function generateMetadata({ params }: PageProps<"/i/[slug]">): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const og = await readAs(SERVICE_READER, () => invitationOgInfo(slug));
  if (!og) return { title: "Undangan", robots: { index: false } };
  const title = `${og.wedding ? "Undangan Pernikahan" : "Undangan"} ${og.hosts}`;
  const description = `${og.day} · ${og.venue}`;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", images: [{ url: `/i/${slug}/og`, width: 1200, height: 630 }] },
  };
}

export default function PublicInvitationPage({ params }: PageProps<"/i/[slug]">) {
  return (
    <Suspense fallback={<InvitationLoading />}>
      <PublicInvitation params={params} />
    </Suspense>
  );
}

async function PublicInvitation({ params }: Pick<PageProps<"/i/[slug]">, "params">) {
  await connection();
  const { slug } = await params;
  const inv = await getPublicInvitation(slug);
  if (!inv) notFound();
  return <TemplateView view={inv.view} />;
}
