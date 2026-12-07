import QRCode from "qrcode";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/data/mock-db";
import { walkinLink } from "@/lib/links";
import { readAs } from "@/lib/data/unit";

/** QR form walk-in umum per acara (PRD F-FRM-04) untuk dicetak di meja tamu. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/acara/[id]/walkin-qr">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const ev = await readAs(admin, () => db().events.find((e) => e.id === id));
  if (!ev) return new Response("Acara tidak ditemukan.", { status: 404 });
  const png = await QRCode.toBuffer(walkinLink(ev.walkinToken), { type: "png", width: 800, margin: 2, errorCorrectionLevel: "M", color: { dark: "#14243A", light: "#FFFFFF" } });
  const download = req.nextUrl.searchParams.get("download") === "1";
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", ...(download ? { "Content-Disposition": `attachment; filename="QR-walk-in.png"` } : {}) },
  });
}
