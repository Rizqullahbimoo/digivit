import QRCode from "qrcode";
import type { NextRequest } from "next/server";
import { isValidGuestCode } from "@/lib/domain/codes-shared";
import { db } from "@/lib/data/mock-db";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/** PNG QR tamu (tombol "Simpan Gambar QR"). Isi QR = kode acak saja; nama file tanpa nama tamu. */
export async function GET(req: NextRequest, ctx: RouteContext<"/g/[kode]/qr">) {
  const { kode } = await ctx.params;
  if (!isValidGuestCode(kode) || !(await readAs(SERVICE_READER, () => db().guests.some((g) => g.code === kode && g.source === "invited")))) return new Response(null, { status: 404 });
  const png = await QRCode.toBuffer(kode, { type: "png", width: 720, margin: 3, errorCorrectionLevel: "M", color: { dark: "#14243A", light: "#FFFFFF" } });
  const download = req.nextUrl.searchParams.get("download") === "1";
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, max-age=3600",
      "X-Robots-Tag": "noindex",
      ...(download ? { "Content-Disposition": `attachment; filename="QR-masuk-${kode.slice(0, 6)}.png"` } : {}),
    },
  });
}
