import { palettes as adat } from "@/templates/undangan/adat-nusantara/palettes";
import { palettes as elegant } from "@/templates/undangan/elegant-classic/palettes";
import { palettes as floral } from "@/templates/undangan/floral-rustic/palettes";
import { palettes as corporate } from "@/templates/undangan/formal-corporate/palettes";
import { palettes as minimalist } from "@/templates/undangan/modern-minimalist/palettes";
import type { InvitationTemplate, TemplateId } from "./types";

/**
 * Katalog 5 template tetap (prompt desain bagian 9). Tampilan ada di templates/undangan/<id>/;
 * di sini metadata, dan palet (diambil dari templates/undangan/<id>/palettes.ts) yang boleh
 * dipilih. Nilai warna adalah DATA template, diperiksa kontrasnya di lib/domain/domain.test.ts.
 */
export const TEMPLATES: InvitationTemplate[] = [
  {
    id: "elegant-classic",
    name: "Elegant Classic",
    category: "wedding",
    mood: "Timeless luxury, romantis",
    description: "Ivory dengan bingkai champagne tipis, nama pasangan besar, ornamen klasik minimalis.",
    palettes: elegant,
  },
  {
    id: "modern-minimalist",
    name: "Modern Minimalist",
    category: "wedding",
    mood: "Bersih, kontemporer",
    description: "Tata letak asimetris, garis geometris, banyak ruang putih.",
    palettes: minimalist,
  },
  {
    id: "floral-rustic",
    name: "Floral / Rustic",
    category: "wedding",
    mood: "Hangat, organik, intim",
    description: "Ilustrasi botanikal, bingkai floral, aksen cat air yang lembut.",
    palettes: floral,
  },
  {
    id: "formal-corporate",
    name: "Formal Corporate",
    category: "formal",
    mood: "Profesional, institusional",
    description: "Grid geometris, pemisah tipis, agenda terstruktur, logo penyelenggara.",
    palettes: corporate,
  },
  {
    id: "adat-nusantara",
    name: "Adat / Nusantara",
    category: "wedding",
    mood: "Budaya, heritage, anggun",
    description: "Pilih budaya: Jawa, Sunda, Minang, Aceh, Lampung, atau Batak. Motif disederhanakan dan konsisten satu budaya, tidak dicampur.",
    palettes: adat,
  },
];

export function getTemplate(id: TemplateId) {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export const TEMPLATE_CATEGORY_LABEL = { wedding: "Wedding", formal: "Resmi", general: "Umum" } as const;

/**
 * Palet yang boleh dipilih: untuk Adat/Nusantara hanya palet budaya yang dipilih (motif & warna
 * tidak dicampur antarbudaya); template lain semua paletnya.
 */
export function palettesFor(t: InvitationTemplate, cultureId: string | null) {
  if (!t.palettes.some((p) => p.culture)) return t.palettes;
  const own = t.palettes.filter((p) => p.culture === (cultureId || "jawa"));
  return own.length ? own : t.palettes.filter((p) => p.culture === "jawa");
}

/** Palet tersimpan, atau palet pertama yang sah bila tidak cocok (template/budaya diganti). */
export function resolvePalette(t: InvitationTemplate, paletteId: string, cultureId: string | null) {
  const list = palettesFor(t, cultureId);
  return list.find((p) => p.id === paletteId) ?? list[0];
}
