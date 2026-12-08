import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/data/mock-db";
import { readAs } from "@/lib/data/unit";
import { fileResponse, mimeOf, SIGNED_URL_TTL } from "@/lib/storage/files";

/**
 * Foto selfie walk-in, khusus admin (PRD 9.2: foto privat, tanpa URL publik).
 * Bucket privat `guest-photos` + signed URL berumur pendek (DEMO: memori).
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/tamu/[guestId]/foto">) {
  const admin = await requireAdmin();
  const { guestId } = await ctx.params;
  const photoPath = await readAs(admin, () => db().guests.find((g) => g.id === guestId)?.photoPath ?? null);
  if (!photoPath) return new Response("Foto tidak ditemukan.", { status: 404 });
  return fileResponse({ bucket: "guest-photos", path: photoPath, mime: mimeOf(photoPath) }, { ttl: SIGNED_URL_TTL.image, cache: "private, no-store" });
}
