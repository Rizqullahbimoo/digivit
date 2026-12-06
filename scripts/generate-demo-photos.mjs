/**
 * Membuat foto DEMO abstrak (bukan foto orang sungguhan) untuk sampul & galeri undangan.
 * Jalankan: node scripts/generate-demo-photos.mjs  → public/demo/foto/*.webp
 * Setiap gambar diberi label "FOTO DEMO" agar tidak dikira foto klien.
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const OUT = "public/demo/foto";
mkdirSync(OUT, { recursive: true });

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function bokeh(w, h, colors, n) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length];
    s += `<circle cx="${(rand() * w).toFixed(0)}" cy="${(rand() * h).toFixed(0)}" r="${(20 + rand() * 120).toFixed(0)}" fill="${c}" opacity="${(0.15 + rand() * 0.45).toFixed(2)}"/>`;
  }
  return s;
}

const scenes = {
  // Sampul: lengkung jendela & cahaya hangat
  "sampul-hangat": (w, h) => `
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2f2a"/><stop offset="1" stop-color="#c9a27a"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>${bokeh(w, h, ["#ffe9c2", "#f6c99a", "#fff6e0"], 34)}
    <path d="M${w * 0.22} ${h} V${h * 0.42} a${w * 0.28} ${w * 0.28} 0 0 1 ${w * 0.56} 0 V${h} Z" fill="#fbeedb" opacity="0.35"/>`,
  "sampul-taman": (w, h) => `
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe7d6"/><stop offset="1" stop-color="#6f8569"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>${bokeh(w, h, ["#ffffff", "#f3d9d6", "#c8d6bd"], 40)}`,
  "sampul-gedung": (w, h) => {
    let s = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ea3bd"/><stop offset="1" stop-color="#1c2b40"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`;
    for (let i = 0; i < 9; i++) {
      const bw = 60 + rand() * 120, bh = h * (0.25 + rand() * 0.5), x = rand() * w;
      s += `<rect x="${x.toFixed(0)}" y="${(h - bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}" fill="#14243a" opacity="${(0.45 + rand() * 0.4).toFixed(2)}"/>`;
    }
    return s + bokeh(w, h * 0.5, ["#ffffff"], 10);
  },
  "galeri-1": (w, h) => `<rect width="${w}" height="${h}" fill="#e9dccb"/>${bokeh(w, h, ["#c5a46d", "#ffffff", "#8a6d4b"], 30)}`,
  "galeri-2": (w, h) => `<rect width="${w}" height="${h}" fill="#2d3a4f"/>${bokeh(w, h, ["#f8e6b8", "#c5a46d", "#ffffff"], 36)}`,
  "galeri-3": (w, h) => `<rect width="${w}" height="${h}" fill="#f1e4e1"/>${bokeh(w, h, ["#c99b9b", "#ffffff", "#8a9a83"], 30)}`,
  "galeri-4": (w, h) => `<rect width="${w}" height="${h}" fill="#5a2a35"/>${bokeh(w, h, ["#c5a46d", "#f8f6f1", "#8c4a5a"], 30)}`,
  "galeri-5": (w, h) => `<rect width="${w}" height="${h}" fill="#dfe6ee"/>${bokeh(w, h, ["#64748b", "#ffffff", "#14243a"], 26)}`,
  "galeri-6": (w, h) => `<rect width="${w}" height="${h}" fill="#cfd8c6"/>${bokeh(w, h, ["#ffffff", "#78634f", "#f8f6f1"], 30)}`,
};

for (const [name, draw] of Object.entries(scenes)) {
  const cover = name.startsWith("sampul");
  const w = cover ? 1080 : 1080, h = cover ? 1440 : 810;
  const base = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${draw(w, h)}</svg>`)).blur(cover ? 14 : 10).png().toBuffer();
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${w - 250}" y="${h - 84}" width="218" height="52" rx="26" fill="#000" opacity="0.45"/><text x="${w - 141}" y="${h - 50}" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="3" fill="#fff" text-anchor="middle">FOTO DEMO</text></svg>`);
  await sharp(base).composite([{ input: label }]).webp({ quality: 62 }).toFile(`${OUT}/${name}.webp`);
  console.log(name);
}
