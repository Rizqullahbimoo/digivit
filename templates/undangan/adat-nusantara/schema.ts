import { baseContentSchema, type TemplateFields } from "../_shared/schema";

/** Template pernikahan: mempelai opsional (maks. 2), jadwal akad/resepsi. Corporate memakai agenda. */
export const schema = baseContentSchema;

export const fields: TemplateFields = {
  couple: true,
  logo: false,
  sessionsLabel: "Jadwal Acara",
  sessionsHint: "Mis. Akad & Resepsi. Untuk acara non-pernikahan, isi sebagai agenda.",
};
