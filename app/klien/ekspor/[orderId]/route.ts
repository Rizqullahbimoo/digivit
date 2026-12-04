import type { NextRequest } from "next/server";
import { getClientSession } from "@/lib/client-session";
import { attendanceExportResponse } from "@/lib/data/attendance-export";
import { ownedOrder } from "@/lib/data/client-portal";

/** Unduh laporan kehadiran dari portal: hanya pemilik, hanya bila hasil tidak ditahan. */
export async function GET(req: NextRequest, ctx: RouteContext<"/klien/ekspor/[orderId]">) {
  const me = await getClientSession();
  if (!me) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });
  const { orderId } = await ctx.params;
  const order = ownedOrder(me.id, orderId);
  if (!order?.eventId) return new Response("Pesanan tidak ditemukan.", { status: 404 });
  if (order.resultsLocked) return new Response("Laporan terbuka setelah pelunasan.", { status: 403 });
  return attendanceExportResponse(order.eventId, req.nextUrl.searchParams.get("format") ?? "xlsx", false);
}
