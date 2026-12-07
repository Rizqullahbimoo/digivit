import { requireAdmin } from "@/lib/auth";
import { audioResponse, musicFileForAdmin } from "@/lib/data/invitation-music";
import { readAs } from "@/lib/data/unit";

/** Dengar ulang musik di editor admin. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/musik/[id]">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const f = await readAs(admin, () => musicFileForAdmin(id));
  return f ? audioResponse(f, "private, max-age=300") : new Response(null, { status: 404 });
}
