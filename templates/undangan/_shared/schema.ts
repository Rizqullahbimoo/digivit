import { z } from "zod";
import { COUPLE_MAX, GALLERY_MAX } from "@/lib/domain/invitation";

/**
 * Field isi undangan yang boleh diisi (sama untuk semua template, F-INV-02). Tiap template
 * menambah aturannya sendiri di templates/undangan/<id>/schema.ts. Tidak ada editor bebas.
 */
export const baseContentSchema = z.object({
  title: z.string().max(80),
  hosts: z.string().min(2).max(160),
  greeting: z.string().max(1000),
  paletteId: z.string().min(1).max(40),
  sessions: z.array(z.object({ id: z.string(), name: z.string().min(2).max(60), startsAt: z.string(), place: z.string().max(120) })).min(1).max(8),
  extraInfo: z.string().max(1000),
  couple: z.array(z.object({ name: z.string().max(80), detail: z.string().max(160) })).max(COUPLE_MAX),
  coverPhotoId: z.string().nullable(),
  galleryPhotoIds: z.array(z.string()).max(GALLERY_MAX),
  logoPhotoId: z.string().nullable(),
  musicId: z.string().nullable(),
});

/** Field yang ditampilkan editor admin untuk template ini. */
export type TemplateFields = {
  /** Bagian mempelai (hanya untuk acara pernikahan). */
  couple: boolean;
  /** Logo penyelenggara. */
  logo: boolean;
  /** Label daftar jadwal di editor. */
  sessionsLabel: string;
  sessionsHint: string;
};
