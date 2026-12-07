import { searchCodesByPhone } from "@/lib/data/checkins";
import { getUsherSession } from "@/lib/usher-session";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** Cari tamu berdasarkan nomor HP (online saja). Hanya kode yang dikembalikan, nomor tidak dikirim. */
export async function GET(req: Request, ctx: RouteContext<"/u/[token]/api/cari">) {
  const { token } = await ctx.params;
  const s = await getUsherSession(token);
  if (!s.ok) return Response.json({ error: s.reason === "access" ? "access" : "session", message: s.message }, { status: s.reason === "access" ? 403 : 401 });
  const q = new URL(req.url).searchParams.get("telp") ?? "";
  return Response.json({ codes: await readAs(SERVICE_READER, () => searchCodesByPhone(s.event.id, q.slice(0, 20))) }, { headers: { "Cache-Control": "no-store" } });
}
