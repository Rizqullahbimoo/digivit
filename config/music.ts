/**
 * Lagu DEMO bawaan (untuk contoh template & data DEMO). Musik undangan sungguhan diunggah admin
 * per acara sesuai permintaan klien (lib/data/invitation-music.ts, keputusan founder 2026-12-06).
 * Diputar otomatis saat tamu membuka undangan; tamu bisa menjeda.
 *
 * Dua lagu di bawah dibangkitkan langsung di browser (Web Audio, nada sintetis buatan sendiri)
 * sehingga bebas hak cipta dan tidak menambah unduhan.
 */
export type MusicTrack =
  | { id: string; title: string; kind: "synth"; preset: "lembut" | "riang"; license: string }
  | { id: string; title: string; kind: "file"; src: string; license: string };

export const MUSIC_TRACKS: MusicTrack[] = [
  { id: "demo-lembut", title: "Nada Lembut (DEMO, sintetis)", kind: "synth", preset: "lembut", license: "Dibuat Digivit, bebas royalti" },
  { id: "demo-riang", title: "Nada Riang (DEMO, sintetis)", kind: "synth", preset: "riang", license: "Dibuat Digivit, bebas royalti" },
];

export function getMusic(id: string | null) {
  return id ? (MUSIC_TRACKS.find((t) => t.id === id) ?? null) : null;
}
