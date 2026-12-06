import { baseContentSchema, type TemplateFields } from "../_shared/schema";

/** Corporate (9.5): logo penyelenggara, agenda berurutan; tanpa bagian mempelai. */
export const schema = baseContentSchema.superRefine((c, ctx) => {
  if (c.couple.length) ctx.addIssue({ code: "custom", path: ["couple"], message: "Template Formal Corporate tidak memakai bagian mempelai." });
});

export const fields: TemplateFields = {
  couple: false,
  logo: true,
  sessionsLabel: "Agenda Acara",
  sessionsHint: "Mis. Registrasi, Pembukaan, Sesi utama. Ditampilkan berurutan sesuai jam.",
};
