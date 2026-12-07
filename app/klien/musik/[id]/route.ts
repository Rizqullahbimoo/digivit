import { getClientSession } from "@/lib/client-session";
import { audioResponse, musicFileForClient } from "@/lib/data/invitation-music";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** Musik untuk pratinjau undangan klien (hanya acara miliknya). */
export async function GET(_req: Request, ctx: RouteContext<"/klien/musik/[id]">) {
  const me = await getClientSession();
  if (!me) return new Response(null, { status: 401 });
  const { id } = await ctx.params;
  const f = await readAs(SERVICE_READER, () => musicFileForClient(me.id, id));
  return f ? audioResponse(f, "private, max-age=300") : new Response(null, { status: 404 });
}
