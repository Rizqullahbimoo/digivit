import { requireAdmin } from "@/lib/auth";
import { audioResponse, musicFileForAdmin } from "@/lib/data/invitation-music";

/** Dengar ulang musik di editor admin. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/musik/[id]">) {
  await requireAdmin();
  const { id } = await ctx.params;
  const f = musicFileForAdmin(id);
  return f ? audioResponse(f, "private, max-age=300") : new Response(null, { status: 404 });
}
