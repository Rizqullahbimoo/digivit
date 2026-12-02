/**
 * Geometri logo Digivit (logo sementara, konsep "The Connected Moment").
 *
 * Untuk mengganti logo: ubah nilai di file ini (dan file statis di
 * public/brand/ + app/icon.svg). Komponen <Logo />, <LogoMark />, dan
 * <LogoWordmark /> membaca dari sini, sehingga layout lain tidak perlu diubah.
 *
 * Simbol: huruf D dibentuk dari tiang + busur (bingkai/portal undangan).
 * Busurnya terbuka di kanan atas; celah itu "disambung" oleh satu titik emas
 * yang mewakili tamu — momen ketika tamu tiba dan tercatat.
 */

/** Simbol, viewBox 0 0 48 48. Garis (stroke) navy. */
export const MARK = {
  viewBox: "0 0 48 48",
  strokeWidth: 5,
  /** Tiang + busur huruf D dengan celah di kanan atas. */
  d: "M28 10.14A16 16 0 0 0 20 8H12V40H20A16 16 0 0 0 35.04 18.53",
  /** Titik tamu (emas) yang mengisi celah busur. */
  dot: { cx: 32.26, cy: 13.72, r: 3.6 },
} as const;

/**
 * Wordmark DIGIVIT geometris, viewBox 0 0 128 24 (tinggi huruf 24, tebal 4).
 * Dibuat sebagai path (bukan <text>) agar tampil sama di PDF, invoice,
 * WhatsApp, dan email tanpa bergantung pada font.
 */
export const WORDMARK = {
  viewBox: "0 0 128 24",
  width: 128,
  height: 24,
  strokeWidth: 4,
  /** Bagian yang digambar dengan stroke (D dan G). */
  strokes: [
    // D (x 0–20)
    "M2 0V24M0 2H8A10 10 0 0 1 8 22H0",
    // G (x 34–58), pusat (46,12) r 10
    "M53.66 5.57A10 10 0 1 0 56 12H47",
  ],
  /** Bagian yang diisi (I, V, T). */
  fills: [
    // I (x 25)
    "M25 0H29V24H25Z",
    // I (x 63)
    "M63 0H67V24H63Z",
    // V (x 72–94)
    "M72 0H76.3L83 18.2L89.7 0H94L85.2 24H80.8Z",
    // I (x 99)
    "M99 0H103V24H99Z",
    // T (x 108–128)
    "M108 0H128V4H120V24H116V4H108Z",
  ],
} as const;

export const BRAND_COLORS = {
  navy: "#14243A",
  gold: "#C5A46D",
  white: "#FFFFFF",
} as const;
