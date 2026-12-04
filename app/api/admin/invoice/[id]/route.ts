import { requireAdmin } from "@/lib/auth";
import { renderInvoicePdf } from "@/lib/data/invoice-pdf";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/invoice/[id]">) {
  await requireAdmin();
  const { id } = await ctx.params;
  const pdf = await renderInvoicePdf(id);
  if (!pdf) return new Response("Invoice tidak ditemukan.", { status: 404 });
  return new Response(new Uint8Array(pdf.buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${pdf.number.replaceAll("/", "-")}.pdf"`, "Cache-Control": "no-store, private" },
  });
}
