import { requireAdmin } from "@/lib/auth";
import { getOrderPhoto } from "@/lib/data/client-portal";
import { readAs } from "@/lib/data/unit";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/foto-pesanan/[id]">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const p = await readAs(admin, () => getOrderPhoto(null, id));
  if (!p) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(p.dataBase64, "base64")), {
    headers: { "Content-Type": p.mime, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}
