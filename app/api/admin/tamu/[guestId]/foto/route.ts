import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/data/mock-db";
import { readAs } from "@/lib/data/unit";

/**
 * Foto selfie walk-in, khusus admin (PRD 9.2: foto privat, tanpa URL publik).
 * DEMO: foto disimpan di memori. Tahap 6: bucket privat Supabase + signed URL berumur pendek.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/tamu/[guestId]/foto">) {
  const admin = await requireAdmin();
  const { guestId } = await ctx.params;
  const photo = await readAs(admin, () => {
    const guest = db().guests.find((g) => g.id === guestId);
    return guest?.photoId ? db().photos.find((p) => p.id === guest.photoId) : null;
  });
  if (!photo) return new Response("Foto tidak ditemukan.", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(photo.dataBase64, "base64")), {
    headers: { "Content-Type": photo.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
