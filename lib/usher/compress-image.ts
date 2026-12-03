"use client";

/**
 * Kompres foto selfie di perangkat (PRD F-FRM-02): sisi terpanjang maks 1080px, JPEG,
 * kualitas diturunkan bertahap sampai < 300 KB. Mengembalikan data URL.
 */
export const PHOTO_MAX_SIDE = 1080;
export const PHOTO_TARGET_BYTES = 300 * 1024;

export async function compressImage(file: File): Promise<string> {
  const bitmap = await loadBitmap(file);
  let side = PHOTO_MAX_SIDE;
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Kanvas tidak tersedia");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.72, 0.62, 0.52]) {
      const url = canvas.toDataURL("image/jpeg", q);
      if (dataUrlBytes(url) <= PHOTO_TARGET_BYTES) return url;
    }
    side = Math.round(side * 0.75);
  }
  throw new Error("Foto terlalu besar");
}

export function dataUrlBytes(url: string) {
  const b64 = url.slice(url.indexOf(",") + 1);
  return Math.floor((b64.length * 3) / 4);
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* lanjut ke <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
