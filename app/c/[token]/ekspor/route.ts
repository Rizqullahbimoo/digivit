import type { NextRequest } from "next/server";
import { attendanceExportResponse } from "@/lib/data/attendance-export";
import { db } from "@/lib/data/mock-db";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** Unduh laporan dari link pantau /c: hanya bila izin unduh aktif dan hasil tidak ditahan. */
export async function GET(req: NextRequest, ctx: RouteContext<"/c/[token]/ekspor">) {
  const { token } = await ctx.params;
  const found = await readAs(SERVICE_READER, () => {
    const d = db();
    const access = d.clientAccess.find((a) => a.token === token && !a.revokedAt);
    if (!access) return null;
    const ev = d.events.find((e) => e.id === access.eventId);
    const order = ev?.orderId ? d.orders.find((o) => o.id === ev.orderId) : null;
    return { access, locked: Boolean(order?.resultsLocked) };
  });
  if (!found) return new Response("Link tidak berlaku.", { status: 404 });
  const { access } = found;
  if (!access.canDownload || found.locked) return new Response("Unduhan tidak tersedia.", { status: 403 });
  return attendanceExportResponse(access.eventId, req.nextUrl.searchParams.get("format") ?? "xlsx", access.hidePhone);
}
