import { buildManifest } from "@/lib/data/checkins";
import { getUsherSession } from "@/lib/usher-session";
import type { UsherApiError } from "@/lib/usher/protocol";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** Daftar tamu minimal untuk perangkat usher (mode siap offline, PRD 9.4). */
export async function GET(_req: Request, ctx: RouteContext<"/u/[token]/api/manifest">) {
  const { token } = await ctx.params;
  const s = await getUsherSession(token);
  if (!s.ok) {
    const body: UsherApiError = { error: s.reason === "access" ? "access" : "session", message: s.message };
    return Response.json(body, { status: s.reason === "access" ? 403 : 401 });
  }
  return Response.json(await readAs(SERVICE_READER, () => buildManifest(s.usher, s.event)), { headers: { "Cache-Control": "no-store" } });
}
