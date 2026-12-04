/**
 * DATA DEMO — BUKAN DATA PRODUKSI.
 * Paket, harga, dan penyedia WhatsApp BELUM diputuskan founder.
 * Semua nilai di sini hanya contoh untuk pratinjau UI dan akan diganti
 * dengan data dari pengaturan admin (tabel `packages`).
 */

export const DEMO_LABEL = "DEMO";

/**
 * Token tetap untuk acara Hari-H di data contoh ("Rapat Tahunan Demo 2026") agar mudah dicoba.
 * Usher: /u/demo-usher-hari-h, PIN 000000. Walk-in mandiri: /w/demo-walkin-hari-h.
 * Token produksi selalu acak (generateAccessToken).
 */
export const DEMO_USHER_TOKEN = "demo-usher-hari-h";
export const DEMO_USHER_PIN = "000000";
export const DEMO_WALKIN_TOKEN = "demo-walkin-hari-h";

/**
 * Kata sandi semua akun klien contoh di portal (/klien/masuk), mis. klien2@contoh.id.
 * Hanya untuk data DEMO; akun sungguhan memakai kata sandi masing-masing.
 */
export const DEMO_CLIENT_PASSWORD = "Demo12345";

/**
 * Kunci server payment gateway untuk mode simulasi (PAYMENT_PROVIDER=mock). BUKAN kunci Midtrans.
 * Produksi memakai MIDTRANS_SERVER_KEY dari environment.
 */
export const DEMO_GATEWAY_SERVER_KEY = "DEMO-SERVER-KEY-BUKAN-RAHASIA";

/** Contoh harga dari prompt desain 7.4 ("hanya data demo, bukan harga paket resmi"). */
export const DEMO_PRICING = {
  packageTotal: 5_000_000,
  dpPercent: 50, // aturan bisnis PRD 4.4 (bukan demo)
} as const;

export const DEMO_PACKAGES = [
  {
    id: "demo-paket-a",
    name: "Paket Contoh A",
    description: "Contoh paket menengah (DEMO).",
    price: 5_000_000,
    maxInvites: 300,
    features: ["Contoh fasilitas 1", "Contoh fasilitas 2", "Contoh fasilitas 3"],
    isRecommended: true,
  },
  {
    id: "demo-paket-b",
    name: "Paket Contoh B",
    description: "Contoh paket kecil (DEMO).",
    price: 3_000_000,
    maxInvites: 150,
    features: ["Contoh fasilitas 1", "Contoh fasilitas 2"],
    isRecommended: false,
  },
  {
    id: "demo-paket-c",
    name: "Paket Contoh C",
    description: "Contoh paket besar (DEMO).",
    price: 8_500_000,
    maxInvites: 600,
    features: ["Contoh fasilitas 1", "Contoh fasilitas 2", "Contoh fasilitas 3", "Contoh fasilitas 4"],
    isRecommended: false,
  },
] as const;
