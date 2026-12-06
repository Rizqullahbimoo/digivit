import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { guestQrSvg } from "@/lib/data/invitation-repo";
import { demoBuildInput } from "@/lib/demo/invitation";
import { TEMPLATES } from "@/lib/domain/templates";
import { getCulture, isCultureId } from "@/templates/undangan/adat-nusantara/cultures";
import { buildInvitationView } from "@/templates/undangan/_shared/build";
import { InvitationLoading } from "@/templates/undangan/_shared/loading";
import { TemplateView } from "@/templates/undangan/registry";

/** Contoh template dengan data DEMO (katalog paket, pilihan template di form pemesanan). */
export async function generateMetadata({ params }: PageProps<"/contoh/[template]">): Promise<Metadata> {
  const { template } = await params;
  const t = TEMPLATES.find((x) => x.id === template);
  return { title: t ? `Contoh template ${t.name}` : "Contoh template", robots: { index: false } };
}

export default function ContohPage({ params, searchParams }: PageProps<"/contoh/[template]">) {
  return (
    <Suspense fallback={<InvitationLoading />}>
      <Contoh params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contoh({ params, searchParams }: Pick<PageProps<"/contoh/[template]">, "params" | "searchParams">) {
  await connection();
  const { template } = await params;
  const sp = await searchParams;
  const t = TEMPLATES.find((x) => x.id === template);
  if (!t) notFound();
  const culture = t.id === "adat-nusantara" && typeof sp.budaya === "string" && isCultureId(sp.budaya) ? sp.budaya : null;
  const input = demoBuildInput(t.id, new Date(), culture);
  // Palet tidak dikenal / bukan milik budaya ini → palet pertama budaya (resolvePalette di build).
  const palette = typeof sp.palet === "string" ? sp.palet : "";
  const view = buildInvitationView({ ...input, content: { ...input.content, paletteId: palette }, qr: { svg: await guestQrSvg("contohdemo23"), pngUrl: null, demo: true } });
  return (
    <>
      <p className="sticky top-0 z-30 bg-navy-900 px-4 py-2 text-center text-caption font-semibold text-white">CONTOH TEMPLATE · data DEMO · {t.name}
        {culture ? ` · ${getCulture(culture).name}` : ""}
      </p>
      <TemplateView view={view} />
    </>
  );
}
