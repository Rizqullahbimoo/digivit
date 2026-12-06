import { recordInvitationOpen } from "@/lib/data/invitation";
import { RateLimiter } from "@/lib/domain/rate-limit";

/** Beacon "sudah membuka" dari halaman undangan (POST via sendBeacon; crawler GET tidak terhitung). */
const limiter = new RateLimiter(30, 10 * 60_000);

export async function POST(req: Request, ctx: RouteContext<"/g/[kode]/buka">) {
  const { kode } = await ctx.params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  if (!limiter.take(`${kode}:${ip}`)) return new Response(null, { status: 429 });
  return new Response(null, { status: recordInvitationOpen(kode) ? 204 : 404 });
}
