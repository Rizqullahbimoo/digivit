/**
 * DATA DEMO — BUKAN DATA PRODUKSI.
 * Paket, harga, dan penyedia WhatsApp BELUM diputuskan founder.
 * Semua nilai di sini hanya contoh untuk pratinjau UI dan akan diganti
 * dengan data dari pengaturan admin (tabel `packages`).
 */

export const DEMO_LABEL = "DEMO";

/** Contoh harga dari prompt desain 7.4 ("hanya data demo, bukan harga paket resmi"). */
export const DEMO_PRICING = {
  packageTotal: 5_000_000,
  dpPercent: 50, // aturan bisnis PRD 4.4 (bukan demo)
} as const;

export const DEMO_PACKAGES = [
  {
    id: "demo-paket-a",
    name: "Paket Contoh A",
    price: 5_000_000,
    maxInvites: 300,
    features: ["Contoh fasilitas 1", "Contoh fasilitas 2"],
  },
] as const;
