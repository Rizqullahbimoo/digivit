import { requireAdmin } from "@/lib/auth";
import { getPaymentProof } from "@/lib/data/client-portal";
import { readAs } from "@/lib/data/unit";

/** Bukti bayar QRIS statis (bucket privat di produksi; di sini hanya untuk admin). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/pembayaran/[id]/bukti">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const p = await readAs(admin, () => getPaymentProof(id));
  if (!p) return new Response("Bukti bayar tidak ditemukan.", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(p.dataBase64, "base64")), {
    headers: { "Content-Type": p.mime, "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" },
  });
}
