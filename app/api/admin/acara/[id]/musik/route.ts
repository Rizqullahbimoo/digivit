import { requireAdmin } from "@/lib/auth";
import { addEventMusic } from "@/lib/data/invitation-music";
import { MUSIC_MAX_BYTES, validateAudioUpload } from "@/lib/domain/audio";
import { adminUnit } from "@/lib/data/unit";

/**
 * Unggah musik latar (admin). Lewat route handler, bukan server action, karena file lagu bisa
 * melebihi batas body server action (6 MB). Format dicek dari isi berkas.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/acara/[id]/musik">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MUSIC_MAX_BYTES + 64 * 1024) return Response.json({ ok: false, message: `Ukuran file maksimal ${MUSIC_MAX_BYTES / 1024 / 1024} MB.` }, { status: 413 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ ok: false, message: "Unggahan tidak terbaca. Coba lagi." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ ok: false, message: "Pilih file musik." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateAudioUpload(file.size, bytes);
  if (!check.ok) return Response.json({ ok: false, message: check.error }, { status: 400 });
  const r = await adminUnit(admin, () => addEventMusic(id, { title: String(form.get("title") ?? ""), fileName: file.name, kind: check.kind, bytes }, admin.name));
  if (!r.ok) return Response.json({ ok: false, message: r.reason }, { status: 400 });
  return Response.json({ ok: true, message: "Musik diunggah.", data: r.data });
}
