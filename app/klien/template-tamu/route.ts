import { getClientSession } from "@/lib/client-session";
import { buildImportTemplate } from "@/lib/data/excel";

export async function GET() {
  if (!(await getClientSession())) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });
  const buf = await buildImportTemplate();
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Template-Daftar-Tamu-Digivit.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
