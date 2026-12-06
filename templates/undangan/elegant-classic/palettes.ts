import type { TemplatePalette } from "@/lib/domain/types";

/** Elegant Classic (prompt desain 9.2). Warna = DATA template; kontras dicek di lib/domain/domain.test.ts. */
export const palettes: TemplatePalette[] = [
  { id: "bawaan", name: "Navy & Champagne", primary: "#14243A", onPrimary: "#F8F6F1", accent: "#C5A46D", secondary: "#E8D9BD", background: "#F8F6F1", ink: "#14243A" },
  { id: "burgundy", name: "Burgundy & Gold", primary: "#5B1F2E", onPrimary: "#FBF8F3", accent: "#C5A46D", secondary: "#EAD9C6", background: "#FBF8F3", ink: "#3A1620" },
  { id: "sage", name: "Sage & Champagne", primary: "#3F5145", onPrimary: "#F8F6F1", accent: "#B89A63", secondary: "#E2E5D8", background: "#F7F7F2", ink: "#2B3830" },
];
