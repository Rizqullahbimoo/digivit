import QRCode from "qrcode";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/data/mock-db";
import { readAs } from "@/lib/data/unit";

/**
 * QR PNG tamu. Isi QR = kode acak saja (bukan nama/HP), sesuai CLAUDE.md.
 * Halaman scan usher (Tahap 3) membaca kode ini.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/tamu/[guestId]/qr">) {
  const admin = await requireAdmin();
  const { guestId } = await ctx.params;
  const guest = await readAs(admin, () => db().guests.find((g) => g.id === guestId));
  if (!guest) return new Response("Tamu tidak ditemukan.", { status: 404 });
  const png = await QRCode.toBuffer(guest.code, { type: "png", width: 600, margin: 2, errorCorrectionLevel: "M", color: { dark: "#14243A", light: "#FFFFFF" } });
  const download = req.nextUrl.searchParams.get("download") === "1";
  const safeName = guest.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 40) || "tamu";
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, no-store",
      ...(download ? { "Content-Disposition": `attachment; filename="QR-${safeName}.png"` } : {}),
    },
  });
}
