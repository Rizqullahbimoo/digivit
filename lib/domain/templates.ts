import type { InvitationTemplate, TemplateId } from "./types";

/**
 * Katalog 5 template tetap (prompt desain bagian 9). Tampilan template dibangun di Tahap 5;
 * di sini hanya metadata dan palet yang boleh dipilih. Nilai warna adalah DATA template
 * (bukan gaya komponen), diperiksa kontrasnya di lib/domain/domain.test.ts.
 */
export const TEMPLATES: InvitationTemplate[] = [
  {
    id: "elegant-classic",
    name: "Elegant Classic",
    category: "wedding",
    mood: "Timeless luxury, romantis",
    description: "Ivory dengan bingkai champagne tipis, nama pasangan besar, ornamen klasik minimalis.",
    palettes: [{ id: "bawaan", name: "Navy & Champagne", primary: "#14243A", onPrimary: "#F8F6F1", accent: "#C5A46D", secondary: "#E8D9BD", background: "#F8F6F1", ink: "#14243A" }],
  },
  {
    id: "modern-minimalist",
    name: "Modern Minimalist",
    category: "wedding",
    mood: "Bersih, kontemporer",
    description: "Tata letak asimetris, garis geometris, banyak ruang putih.",
    palettes: [{ id: "bawaan", name: "Charcoal & Beige", primary: "#242424", onPrimary: "#FFFFFF", accent: "#D8C9B7", secondary: "#14243A", background: "#FFFFFF", ink: "#242424" }],
  },
  {
    id: "floral-rustic",
    name: "Floral / Rustic",
    category: "wedding",
    mood: "Hangat, organik, intim",
    description: "Ilustrasi botanikal, bingkai floral, aksen cat air yang lembut.",
    palettes: [{ id: "bawaan", name: "Sage & Dusty Rose", primary: "#78634F", onPrimary: "#F8F6F1", accent: "#8A9A83", secondary: "#C99B9B", background: "#F8F6F1", ink: "#4A3F35" }],
  },
  {
    id: "formal-corporate",
    name: "Formal Corporate",
    category: "formal",
    mood: "Profesional, institusional",
    description: "Grid geometris, pemisah tipis, agenda terstruktur, logo penyelenggara.",
    palettes: [{ id: "bawaan", name: "Navy & Steel", primary: "#14243A", onPrimary: "#FFFFFF", accent: "#C5A46D", secondary: "#64748B", background: "#FFFFFF", ink: "#14243A" }],
  },
  {
    id: "adat-nusantara",
    name: "Adat / Nusantara",
    category: "wedding",
    mood: "Budaya, heritage, anggun",
    description: "Motif batik geometris dan ornamen ukiran yang disederhanakan, konsisten satu tema budaya.",
    palettes: [{ id: "bawaan", name: "Maroon & Gold", primary: "#632B3B", onPrimary: "#F8F6F1", accent: "#C5A46D", secondary: "#49382D", background: "#F8F6F1", ink: "#49382D" }],
  },
];

export function getTemplate(id: TemplateId) {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export const TEMPLATE_CATEGORY_LABEL = { wedding: "Wedding", formal: "Resmi", general: "Umum" } as const;
