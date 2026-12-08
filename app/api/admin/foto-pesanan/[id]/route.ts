import { requireAdmin } from "@/lib/auth";
import { getOrderPhoto } from "@/lib/data/client-portal";
import { readAs } from "@/lib/data/unit";
import { fileResponse, SIGNED_URL_TTL } from "@/lib/storage/files";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/foto-pesanan/[id]">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const p = await readAs(admin, () => getOrderPhoto(null, id));
  if (!p) return new Response(null, { status: 404 });
  return fileResponse({ bucket: "order-photos", path: p.storagePath, mime: p.mime }, { ttl: SIGNED_URL_TTL.image, cache: "private, max-age=300" });
}
