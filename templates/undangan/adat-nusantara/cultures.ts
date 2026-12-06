/**
 * Tema budaya Adat/Nusantara (keputusan founder 2026-12-06): Jawa, Sunda, Minang, Aceh,
 * Lampung, Batak. Setiap budaya punya motif & palet sendiri; motif TIDAK dicampur antarbudaya.
 * Motif digambar ulang secara sederhana (geometris), bukan salinan karya/kain tertentu.
 * Perlu ditinjau orang yang memahami budaya masing-masing sebelum dipakai klien sungguhan.
 */
export const ADAT_CULTURES = [
  { id: "jawa", name: "Jawa", motifs: "Kawung, parang, tumpal" },
  { id: "sunda", name: "Sunda", motifs: "Lereng Priangan, kujang, kembang" },
  { id: "minang", name: "Minang", motifs: "Pucuak rabuang, itiak pulang patang, gonjong" },
  { id: "aceh", name: "Aceh", motifs: "Pintu Aceh, bungong jeumpa" },
  { id: "lampung", name: "Lampung", motifs: "Siger, kapal tapis, belah ketupat tapis" },
  { id: "batak", name: "Batak", motifs: "Gorga simeol-meol, ipon-ipon" },
] as const;

export type AdatCultureId = (typeof ADAT_CULTURES)[number]["id"];
export const DEFAULT_CULTURE: AdatCultureId = "jawa";

export function getCulture(id: string | null | undefined) {
  return ADAT_CULTURES.find((c) => c.id === id) ?? ADAT_CULTURES[0];
}
export const isCultureId = (id: string | null | undefined): id is AdatCultureId => ADAT_CULTURES.some((c) => c.id === id);
