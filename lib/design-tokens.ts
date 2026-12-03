/**
 * Cermin token dari app/globals.css untuk dokumentasi (halaman /design-system)
 * dan untuk konteks non-CSS (PDF, email, OG image).
 * Jika mengubah nilai di sini, ubah juga di app/globals.css.
 */

export type ColorToken = {
  name: string;
  /** nama utilitas Tailwind, mis. "navy-900" → bg-navy-900 / text-navy-900 */
  token: string;
  hex: string;
  usage: string;
};

export const brandColors: ColorToken[] = [
  { name: "Midnight Navy", token: "navy-900", hex: "#14243A", usage: "Brand utama, sidebar, heading" },
  { name: "Deep Navy", token: "navy-800", hex: "#1D3552", usage: "Hover, permukaan sekunder" },
  { name: "Navy Light", token: "navy-700", hex: "#304B69", usage: "Interaksi sekunder" },
  { name: "Champagne Gold", token: "gold-500", hex: "#C5A46D", usage: "Aksen, dekorasi, highlight" },
  { name: "Gold Light", token: "gold-200", hex: "#E8D9BD", usage: "Latar dekoratif" },
  { name: "Gold Text", token: "gold-700", hex: "#7A5F2C", usage: "Teks emas kecil (lolos AA)" },
  { name: "Warm Ivory", token: "ivory", hex: "#F8F6F1", usage: "Latar editorial" },
  { name: "Pure White", token: "white", hex: "#FFFFFF", usage: "Card dan form" },
];

export const neutralColors: ColorToken[] = [
  { name: "Gray 50", token: "gray-50", hex: "#F8FAFC", usage: "Latar aplikasi" },
  { name: "Gray 100", token: "gray-100", hex: "#F1F5F9", usage: "Permukaan halus" },
  { name: "Gray 200", token: "gray-200", hex: "#E2E8F0", usage: "Border dekoratif" },
  { name: "Gray 400", token: "gray-400", hex: "#94A3B8", usage: "Ikon nonaktif, dekorasi" },
  { name: "Gray 500", token: "gray-500", hex: "#64748B", usage: "Placeholder" },
  { name: "Gray 700", token: "gray-700", hex: "#334155", usage: "Teks isi" },
  { name: "Gray 900", token: "gray-900", hex: "#0F172A", usage: "Teks utama" },
];

export const semanticColors = [
  { name: "Success", base: "#16865B", bg: "#E8F7EF", fg: "#137A52", token: "success" },
  { name: "Warning", base: "#B7791F", bg: "#FFF5DF", fg: "#94600F", token: "warning" },
  { name: "Danger", base: "#C24141", bg: "#FDECEC", fg: "#A83636", token: "danger" },
  { name: "Information", base: "#2563EB", bg: "#EFF6FF", fg: "#1D4ED8", token: "info" },
] as const;

export const uiAliases: ColorToken[] = [
  { name: "Canvas", token: "canvas", hex: "#F8FAFC", usage: "Latar halaman aplikasi" },
  { name: "Surface", token: "surface", hex: "#FFFFFF", usage: "Card, form, modal" },
  { name: "Foreground", token: "fg", hex: "#0F172A", usage: "Judul & teks penting" },
  { name: "Body", token: "fg-body", hex: "#334155", usage: "Teks isi" },
  { name: "Muted", token: "fg-muted", hex: "#5B6A80", usage: "Teks sekunder (AA di semua latar terang)" },
  { name: "Border", token: "border", hex: "#E2E8F0", usage: "Garis card & pemisah" },
  { name: "Border Strong", token: "border-strong", hex: "#8391A6", usage: "Batas kontrol form (≥3:1)" },
  { name: "Ring", token: "ring", hex: "#1D3552", usage: "Indikator fokus keyboard" },
];

export const typeScale = [
  { name: "Display", cls: "text-display", desktop: 64, mobile: 40, weight: 600, lh: 1.1, font: "display" },
  { name: "H1", cls: "text-h1", desktop: 48, mobile: 34, weight: 700, lh: 1.2, font: "sans" },
  { name: "H2", cls: "text-h2", desktop: 36, mobile: 28, weight: 600, lh: 1.2, font: "sans" },
  { name: "H3", cls: "text-h3", desktop: 28, mobile: 24, weight: 600, lh: 1.2, font: "sans" },
  { name: "H4", cls: "text-h4", desktop: 22, mobile: 20, weight: 600, lh: 1.2, font: "sans" },
  { name: "Body Large", cls: "text-body-lg", desktop: 18, mobile: 17, weight: 400, lh: 1.6, font: "sans" },
  { name: "Body", cls: "text-body", desktop: 16, mobile: 16, weight: 400, lh: 1.6, font: "sans" },
  { name: "Body Small", cls: "text-body-sm", desktop: 14, mobile: 14, weight: 400, lh: 1.6, font: "sans" },
  { name: "Caption", cls: "text-caption", desktop: 12, mobile: 12, weight: 500, lh: 1.4, font: "sans" },
  { name: "Button", cls: "text-button", desktop: 14, mobile: 14, weight: 600, lh: 1.25, font: "sans" },
] as const;

export const spacing = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24].map((n) => ({
  token: `space-${n}`,
  px: n * 4,
  tailwind: `p-${n} / gap-${n} / m-${n}`,
}));

export const radii = [
  { name: "Small input", token: "rounded-input", px: 8 },
  { name: "Button", token: "rounded-button", px: 10 },
  { name: "Card", token: "rounded-card", px: 14 },
  { name: "Large card", token: "rounded-card-lg", px: 20 },
  { name: "Modal", token: "rounded-modal", px: 20 },
  { name: "Hero media", token: "rounded-hero", px: 24 },
  { name: "Pill badge", token: "rounded-pill", px: 999 },
] as const;

export const shadows = [
  { name: "Card", token: "shadow-card", value: "0 2px 8px rgba(15,23,42,0.04)" },
  { name: "Floating card", token: "shadow-floating", value: "0 8px 24px rgba(15,23,42,0.08)" },
  { name: "Modal", token: "shadow-modal", value: "0 20px 60px rgba(15,23,42,0.16)" },
  { name: "Tombol timbul", token: "shadow-button", value: "inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -3px 0 rgba(15,23,42,0.22), 0 2px 4px rgba(15,23,42,0.14), 0 6px 14px rgba(15,23,42,0.12)" },
  { name: "Tombol timbul (hover)", token: "shadow-button-hover", value: "… 0 4px 8px rgba(15,23,42,0.16), 0 10px 22px rgba(15,23,42,0.14)" },
  { name: "Tombol ditekan", token: "shadow-button-pressed", value: "inset 0 2px 4px rgba(15,23,42,0.24)" },
] as const;

export const breakpoints = [
  { name: "Small mobile", range: "320–374px", token: "(dasar)", columns: 4, padding: 16 },
  { name: "Mobile", range: "375–767px", token: "xs: 375px", columns: 4, padding: 16 },
  { name: "Tablet", range: "768–1023px", token: "md: 768px", columns: 8, padding: 24 },
  { name: "Desktop", range: "1024–1439px", token: "lg: 1024px", columns: 12, padding: 32 },
  { name: "Large desktop", range: "≥1440px", token: "2xl: 1440px", columns: 12, padding: 32 },
] as const;

export const motion = [
  { name: "Fast", ms: 120, usage: "Hover tombol" },
  { name: "Normal", ms: 200, usage: "Hover card, modal, toast" },
  { name: "Smooth", ms: 300, usage: "Transisi halaman/layout" },
  { name: "Editorial", ms: 500, usage: "Pembuka undangan" },
] as const;

/**
 * Warna khusus pratinjau pesan WhatsApp di konsol broadcast (Tahap 2).
 * Hanya untuk meniru tampilan chat; bukan bagian palet brand.
 */
export const previewColors: ColorToken[] = [
  { name: "WA Wallpaper", token: "wa-wallpaper", hex: "#E5DDD5", usage: "Latar pratinjau chat" },
  { name: "WA Bubble", token: "wa-bubble", hex: "#DCF8C6", usage: "Gelembung pesan keluar" },
  { name: "WA Ink", token: "wa-ink", hex: "#111B21", usage: "Teks pesan" },
  { name: "WA Meta", token: "wa-meta", hex: "#4A5A63", usage: "Jam & status pesan (kontras 6,2:1)" },
];

/** Layar hasil scan usher (Tahap 3). Teks di atasnya memakai gray-900 (kontras ±10:1). */
export const scanColors: ColorToken[] = [
  { name: "Scan Warning", token: "scan-warning", hex: "#F2B632", usage: "Layar penuh 'QR sudah digunakan'" },
];
