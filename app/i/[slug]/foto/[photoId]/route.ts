import { getInvitationPhoto } from "@/lib/data/invitation-repo";
import { readAs, SERVICE_READER } from "@/lib/data/unit";
import { fileResponse, SIGNED_URL_TTL } from "@/lib/storage/files";

/**
 * Foto undangan publik. Hanya foto yang dipakai undangan terbit ini (sampul, galeri, logo)
 * dan milik pesanannya; foto lain di bucket privat tetap tertutup.
 */
export async function GET(_req: Request, ctx: RouteContext<"/i/[slug]/foto/[photoId]">) {
  const { slug, photoId } = await ctx.params;
  const p = await readAs(SERVICE_READER, () => getInvitationPhoto(slug, photoId));
  if (!p) return new Response(null, { status: 404 });
  return fileResponse({ bucket: "order-photos", path: p.storagePath, mime: p.mime }, { ttl: SIGNED_URL_TTL.image, cache: "public, max-age=3600", noindex: true });
}
