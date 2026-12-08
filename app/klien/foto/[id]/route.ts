import { getClientSession } from "@/lib/client-session";
import { getOrderPhoto } from "@/lib/data/client-portal";
import { readAs, SERVICE_READER } from "@/lib/data/unit";
import { fileResponse, SIGNED_URL_TTL } from "@/lib/storage/files";

/** Foto undangan milik klien (padanan signed URL bucket privat). */
export async function GET(_req: Request, ctx: RouteContext<"/klien/foto/[id]">) {
  const me = await getClientSession();
  if (!me) return new Response(null, { status: 401 });
  const { id } = await ctx.params;
  const p = await readAs(SERVICE_READER, () => getOrderPhoto(me.id, id));
  if (!p) return new Response(null, { status: 404 });
  return fileResponse({ bucket: "order-photos", path: p.storagePath, mime: p.mime }, { ttl: SIGNED_URL_TTL.image, cache: "private, max-age=300" });
}
