import { getInvitationPhoto } from "@/lib/data/invitation-repo";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/**
 * Foto undangan publik. Hanya foto yang dipakai undangan terbit ini (sampul, galeri, logo)
 * dan milik pesanannya; foto lain di bucket privat tetap tertutup.
 */
export async function GET(_req: Request, ctx: RouteContext<"/i/[slug]/foto/[photoId]">) {
  const { slug, photoId } = await ctx.params;
  const p = await readAs(SERVICE_READER, () => getInvitationPhoto(slug, photoId));
  if (!p) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(p.dataBase64, "base64")), {
    headers: { "Content-Type": p.mime, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" },
  });
}
