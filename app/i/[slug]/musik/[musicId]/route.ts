import { audioResponse, musicFileForPublic } from "@/lib/data/invitation-music";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** Musik undangan publik: hanya file yang dipakai undangan terbit ini. */
export async function GET(_req: Request, ctx: RouteContext<"/i/[slug]/musik/[musicId]">) {
  const { slug, musicId } = await ctx.params;
  const f = await readAs(SERVICE_READER, () => musicFileForPublic(slug, musicId));
  return f ? audioResponse(f, "public, max-age=3600") : new Response(null, { status: 404 });
}
