import type { TemplatePalette } from "@/lib/domain/types";

/**
 * Adat / Nusantara (prompt desain 9.6). Palet dikelompokkan per budaya (`culture`); editor hanya
 * menawarkan palet budaya yang dipilih. Palet pertama tiap budaya = bawaannya. Kontras dites.
 */
export const palettes: TemplatePalette[] = [
  // Jawa
  { id: "bawaan", culture: "jawa", name: "Maroon & Gold", primary: "#632B3B", onPrimary: "#F8F6F1", accent: "#C5A46D", secondary: "#49382D", background: "#F8F6F1", ink: "#49382D" },
  { id: "sogan", culture: "jawa", name: "Sogan", primary: "#5A3A22", onPrimary: "#F8F1E4", accent: "#C5A46D", secondary: "#2E2219", background: "#F6EFE3", ink: "#3B2A1D" },
  { id: "pandan", culture: "jawa", name: "Hijau Pandan", primary: "#24463A", onPrimary: "#F8F6F1", accent: "#C5A46D", secondary: "#49382D", background: "#F6F3EA", ink: "#2A3B33" },
  // Sunda
  { id: "sunda-hijau", culture: "sunda", name: "Hijau Daun & Emas", primary: "#2F5233", onPrimary: "#F8F6F1", accent: "#C9A45C", secondary: "#6B4E2E", background: "#F7F4EC", ink: "#263A2A" },
  { id: "sunda-biru", culture: "sunda", name: "Biru Priangan", primary: "#24405C", onPrimary: "#F8F6F1", accent: "#C9A45C", secondary: "#5C4632", background: "#F6F4EE", ink: "#22303F" },
  // Minang
  { id: "minang-merah", culture: "minang", name: "Merah Songket", primary: "#8B1E24", onPrimary: "#FBF6EC", accent: "#D4AF37", secondary: "#1F1A17", background: "#FBF6EC", ink: "#3A1E14" },
  { id: "minang-hitam", culture: "minang", name: "Hitam & Emas", primary: "#1F1A17", onPrimary: "#FBF6EC", accent: "#D4AF37", secondary: "#8B1E24", background: "#FAF6EE", ink: "#2A211C" },
  // Aceh
  { id: "aceh-merah", culture: "aceh", name: "Merah & Kuning", primary: "#9B1C1C", onPrimary: "#FDF8EC", accent: "#E0B33A", secondary: "#1F4D35", background: "#FDF8EC", ink: "#3B1A12" },
  { id: "aceh-hijau", culture: "aceh", name: "Hijau & Kuning", primary: "#1F4D35", onPrimary: "#FDF8EC", accent: "#E0B33A", secondary: "#9B1C1C", background: "#FBF7EC", ink: "#1E3327" },
  // Lampung
  { id: "lampung-tapis", culture: "lampung", name: "Tapis Emas", primary: "#6E2A1E", onPrimary: "#FBF5E8", accent: "#D2A64A", secondary: "#2E2A24", background: "#FBF5E8", ink: "#3A2219" },
  { id: "lampung-krem", culture: "lampung", name: "Krem & Cokelat", primary: "#4A3A1A", onPrimary: "#FBF5E8", accent: "#C99A3C", secondary: "#6E2A1E", background: "#F9F3E6", ink: "#3A2E17" },
  // Batak
  { id: "batak-gorga", culture: "batak", name: "Gorga (Hitam-Merah-Putih)", primary: "#1C1A19", onPrimary: "#F7F3EE", accent: "#A3201F", secondary: "#A3201F", background: "#F7F3EE", ink: "#1C1A19" },
  { id: "batak-merah", culture: "batak", name: "Merah Gorga", primary: "#8E1B1B", onPrimary: "#F7F3EE", accent: "#1C1A19", secondary: "#1C1A19", background: "#F7F3EE", ink: "#2A1A18" },
];
