/** Perhitungan rasio kontras WCAG 2.x untuk warna hex #RRGGBB. */

function channel(v: number) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(h.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** "text" = teks normal (4.5), "large" = teks besar (3), "ui" = komponen UI (3). */
export function passesAA(ratio: number, kind: "text" | "large" | "ui" = "text") {
  return ratio >= (kind === "text" ? 4.5 : 3);
}
