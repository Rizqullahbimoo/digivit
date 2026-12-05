/**
 * URL publik. Domain produksi belum ditetapkan; atur lewat NEXT_PUBLIC_APP_URL.
 * Halaman /u (usher) dan /w (walk-in) ada sejak Tahap 3; /g dan /c menyusul.
 */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
/** Host Digivit untuk validasi link di teks undangan (F-WAQ-63). */
export const APP_HOST = new URL(APP_URL).hostname;

/** Link pribadi tamu: halaman QR (PRD T1). */
export const guestLink = (code: string) => `${APP_URL}/g/${code}`;
/**
 * {link_undangan} di pesan WhatsApp. Sementara sama dengan link QR (/g/[kode]); halaman undangan
 * bertemplate /i/[slug]?to=[kode] beserta pencatatan pembukaan dibangun di Tahap 5.
 */
export const invitationLink = (code: string) => guestLink(code);
/** Link akses usher (PRD U1), dipasangkan dengan PIN. */
export const usherLink = (token: string) => `${APP_URL}/u/${token}`;
/** Link lihat-saja klien (PRD 12.3 /c/[token]). */
export const clientLink = (token: string) => `${APP_URL}/c/${token}`;
/** Form walk-in umum (PRD T4). */
export const walkinLink = (token: string) => `${APP_URL}/w/${token}`;
