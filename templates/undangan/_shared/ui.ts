/**
 * Kelas tombol & teks undangan yang memakai warna palet (--inv-*). Radius per template lewat
 * --inv-radius. Tombol tetap timbul halus (btn-raised), target sentuh ≥ 44px.
 */
export const invBtn =
  "btn-raised inline-flex min-h-11 select-none items-center justify-center gap-2 rounded-(--inv-radius) px-5 text-[0.9375rem] font-semibold tracking-wide disabled:opacity-60 [&_svg]:size-[18px] [&_svg]:shrink-0";
export const invBtnPrimary = `${invBtn} bg-(--inv-primary) text-(--inv-on-primary) hover:brightness-110`;
export const invBtnOutline = `${invBtn} border border-(--inv-primary) bg-(--inv-bg) text-(--inv-primary) hover:bg-(--inv-primary)/5`;
/** Tombol di atas latar warna utama (cover gelap). */
export const invBtnOnPrimary = `${invBtn} bg-(--inv-on-primary) text-(--inv-primary) hover:brightness-95`;

export const LABEL = {
  to: "Kepada Yth.",
  open: "Buka Undangan",
  rsvp: "Konfirmasi Kehadiran",
  qr: "QR Masuk Anda",
  map: "Buka Google Maps",
  gallery: "Galeri",
  countdown: "Menuju Hari Bahagia",
  countdownAgenda: "Menuju Acara",
  info: "Informasi",
  agenda: "Agenda",
  schedule: "Waktu & Tempat",
  generalGuest: "Bapak/Ibu/Saudara/i",
} as const;
