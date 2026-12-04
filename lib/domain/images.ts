import { MAX_PHOTO_BYTES, PHOTO_DATA_URL, photoBytes } from "./walkin";

/* Hanya untuk server (memakai Buffer). */

/**
 * Gambar data URL (jpeg/webp/png) yang aman disimpan: jenis dicek dari prefiks DAN dari
 * byte awal berkas (bukan hanya klaim browser), ukuran dibatasi.
 */
export function parseImageDataUrl(dataUrl: string, maxBytes = MAX_PHOTO_BYTES): { mime: string; base64: string } | { error: string } {
  if (typeof dataUrl !== "string" || dataUrl.length > maxBytes * 1.4 + 100 || !PHOTO_DATA_URL.test(dataUrl)) return { error: "Berkas harus gambar JPG, PNG, atau WebP." };
  if (photoBytes(dataUrl) > maxBytes) return { error: `Ukuran gambar maksimal ${Math.round(maxBytes / 1024)} KB.` };
  const mime = `image/${dataUrl.slice(11, dataUrl.indexOf(";"))}`;
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const head = Buffer.from(base64.slice(0, 24), "base64");
  const isJpeg = head[0] === 0xff && head[1] === 0xd8;
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const isWebp = head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP";
  const ok = (mime === "image/jpeg" && isJpeg) || (mime === "image/png" && isPng) || (mime === "image/webp" && isWebp);
  if (!ok) return { error: "Isi berkas tidak sesuai jenis gambar." };
  return { mime, base64 };
}
