import { ImageResponse } from "next/og";
import { invitationOgInfo } from "@/lib/data/invitation-repo";
import { TEMPLATES } from "@/lib/domain/templates";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/**
 * Gambar pratinjau link (Open Graph) untuk WhatsApp, dipakai /i/[slug] dan /g/[kode].
 * Tanpa nama tamu: hanya nama penyelenggara, tanggal, dan tempat. Warna dari palet template.
 */
export async function GET(_req: Request, ctx: RouteContext<"/i/[slug]/og">) {
  const { slug } = await ctx.params;
  const og = await readAs(SERVICE_READER, () => invitationOgInfo(slug));
  if (!og) return new Response(null, { status: 404 });
  const t = TEMPLATES.find((x) => x.id === og.templateId);
  const p = t?.palettes.find((x) => x.id === og.paletteId) ?? t?.palettes[0];
  if (!p) return new Response(null, { status: 404 });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 36, background: p.primary }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            background: p.background,
            color: p.ink,
            border: `3px solid ${p.accent}`,
            textAlign: "center",
            padding: 48,
          }}
        >
          <div style={{ fontSize: 26, letterSpacing: 8, textTransform: "uppercase" }}>{og.title || (og.wedding ? "Undangan Pernikahan" : "Undangan")}</div>
          <div style={{ fontSize: 76, fontWeight: 700, color: p.primary, lineHeight: 1.1, maxWidth: 980 }}>{og.hosts}</div>
          <div style={{ width: 120, height: 3, background: p.accent }} />
          <div style={{ fontSize: 32 }}>{og.day}</div>
          <div style={{ fontSize: 26 }}>{og.venue}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
