/** Template pesan undangan — aman dipakai di server maupun browser (pratinjau). */

/** Variabel template pesan (PRD US-A15): {nama}, {link}, {acara}, {tanggal}. */
export function fillMessage(template: string, vars: Record<"nama" | "link" | "acara" | "tanggal", string>) {
  return template.replace(/\{(nama|link|acara|tanggal)\}/g, (_, k: keyof typeof vars) => vars[k]);
}

export const DEFAULT_MESSAGE_TEMPLATE = [
  "Yth. {nama},",
  "",
  "Dengan hormat, kami mengundang Anda untuk hadir di {acara} pada {tanggal}.",
  "",
  "Undangan dan QR pribadi Anda: {link}",
  "",
  "Tunjukkan QR tersebut kepada petugas penerima tamu saat tiba. Terima kasih.",
].join("\n");
