import { z } from "zod";
import { applySyncOps, findUsherByToken } from "@/lib/data/checkins";
import { getUsherSession } from "@/lib/usher-session";
import { MAX_OPS_PER_SYNC, MAX_SYNC_BODY_BYTES, type SyncResponse, type UsherApiError } from "@/lib/usher/protocol";
import { serviceUnit } from "@/lib/data/unit";

const str = (max: number) => z.string().max(max);
const base = { ref: str(64).min(8), deviceId: str(64) };
const opSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("scan"), ...base, code: str(300), method: z.enum(["qr", "manual_search"]), at: str(40), offline: z.boolean(), companions: z.number().int().min(0).max(50).nullable() }),
  z.object({ kind: z.literal("companions"), ...base, checkinRef: str(64), count: z.number().int().min(0).max(50) }),
  z.object({
    kind: z.literal("walkin"),
    ...base,
    at: str(40),
    offline: z.boolean(),
    data: z.object({ name: str(200), institution: str(200).optional(), phone: str(40).optional(), email: str(200).optional(), photo: str(1_000_000).optional(), consent: z.boolean() }),
  }),
]);
const bodySchema = z.object({ ops: z.array(opSchema).min(1).max(MAX_OPS_PER_SYNC) });

const fail = (status: number, body: UsherApiError) => Response.json(body, { status });

/**
 * Sinkronisasi antrean perangkat usher (PRD 9.4). Dipakai juga untuk scan online (1 op).
 * Idempoten per `ref`. Jam check-in: server bila online, perangkat bila offline (ditandai).
 */
export async function POST(req: Request, ctx: RouteContext<"/u/[token]/api/sync">) {
  const { token } = await ctx.params;
  const s = await getUsherSession(token);
  if (!s.ok) return fail(s.reason === "access" ? 403 : 401, { error: s.reason === "access" ? "access" : "session", message: s.message });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_SYNC_BODY_BYTES) return fail(413, { error: "too_large", message: "Data terlalu besar. Sinkron dalam beberapa bagian." });
  const text = await req.text();
  if (text.length > MAX_SYNC_BODY_BYTES) return fail(413, { error: "too_large", message: "Data terlalu besar. Sinkron dalam beberapa bagian." });

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(400, { error: "bad_request", message: "Format data tidak dikenali." });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return fail(400, { error: "bad_request", message: "Format data tidak dikenali." });

  // Usher & acara dicari ulang di dalam unit tulis (data terbaru transaksi ini).
  const ops = parsed.data.ops;
  const results = await serviceUnit(() => {
    const current = findUsherByToken(token);
    if (!current) return [];
    return applySyncOps(current.usher, current.event, ops);
  });
  const body: SyncResponse = { results, serverTime: new Date().toISOString() };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
