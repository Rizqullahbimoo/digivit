import { requireAdmin } from "@/lib/auth";
import { getPaymentProof } from "@/lib/data/client-portal";
import { readAs } from "@/lib/data/unit";
import { fileResponse, SIGNED_URL_TTL } from "@/lib/storage/files";

/** Bukti bayar QRIS statis, khusus admin (bucket privat `payment-proofs`, signed URL berumur pendek). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/pembayaran/[id]/bukti">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const p = await readAs(admin, () => getPaymentProof(id));
  if (!p) return new Response("Bukti bayar tidak ditemukan.", { status: 404 });
  return fileResponse({ bucket: "payment-proofs", path: p.storagePath, mime: p.mime }, { ttl: SIGNED_URL_TTL.proof, cache: "no-store, private" });
}
