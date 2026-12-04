import { getClientSession } from "@/lib/client-session";
import { renderInvoicePdf } from "@/lib/data/invoice-pdf";

/** Invoice PDF untuk pemilik pesanan saja (cookie sesi klien, path /klien). */
export async function GET(_req: Request, ctx: RouteContext<"/klien/invoice/[id]">) {
  const me = await getClientSession();
  if (!me) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });
  const { id } = await ctx.params;
  const pdf = await renderInvoicePdf(id);
  // 404 juga untuk invoice milik klien lain (tidak membocorkan keberadaannya).
  if (!pdf || pdf.orderClientId !== me.id) return new Response("Invoice tidak ditemukan.", { status: 404 });
  return new Response(new Uint8Array(pdf.buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${pdf.number.replaceAll("/", "-")}.pdf"`, "Cache-Control": "no-store, private" },
  });
}
