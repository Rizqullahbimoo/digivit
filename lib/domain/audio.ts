/**
 * Validasi file musik latar yang diunggah admin (bukan klien). Dicek dari isi berkas (magic bytes),
 * bukan hanya nama/ekstensi. Batas ukuran menjaga undangan tetap ringan di jaringan seluler.
 */
export const MUSIC_MAX_BYTES = 8 * 1024 * 1024;
export const MUSIC_TITLE_MAX = 80;
export const MUSIC_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg";

export type AudioKind = { mime: "audio/mpeg" | "audio/mp4" | "audio/ogg" | "audio/aac"; ext: string };

/** Kenali format dari byte awal: MP3 (ID3 / frame sync), M4A/AAC (ftyp), OGG (OggS), AAC ADTS. */
export function sniffAudio(bytes: Uint8Array): AudioKind | null {
  const at = (i: number) => bytes[i] ?? -1;
  const ascii = (from: number, len: number) => String.fromCharCode(...bytes.slice(from, from + len));
  if (bytes.length < 12) return null;
  if (ascii(0, 3) === "ID3") return { mime: "audio/mpeg", ext: "mp3" };
  if (ascii(4, 4) === "ftyp") return { mime: "audio/mp4", ext: "m4a" };
  if (ascii(0, 4) === "OggS") return { mime: "audio/ogg", ext: "ogg" };
  if (at(0) === 0xff && (at(1) & 0xf6) === 0xf0) return { mime: "audio/aac", ext: "aac" };
  if (at(0) === 0xff && (at(1) & 0xe0) === 0xe0) return { mime: "audio/mpeg", ext: "mp3" };
  return null;
}

export function validateAudioUpload(size: number, bytes: Uint8Array): { ok: true; kind: AudioKind } | { ok: false; error: string } {
  if (size === 0) return { ok: false, error: "File kosong." };
  if (size > MUSIC_MAX_BYTES) return { ok: false, error: `Ukuran file maksimal ${MUSIC_MAX_BYTES / 1024 / 1024} MB. Kompres lagu (mis. MP3 128 kbps) lalu unggah lagi.` };
  const kind = sniffAudio(bytes);
  if (!kind) return { ok: false, error: "Format tidak didukung. Gunakan MP3, M4A, AAC, atau OGG." };
  return { ok: true, kind };
}

/** Judul tampilan dari nama file bila admin tidak mengisi judul. */
export function titleFromFileName(name: string) {
  const t = name.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return (t || "Musik latar").slice(0, MUSIC_TITLE_MAX);
}
