/**
 * URL publik. Domain produksi belum ditetapkan; atur lewat NEXT_PUBLIC_APP_URL.
 * /u (usher) & /w (walk-in) sejak Tahap 3, /c sejak Tahap 4, /g & /i sejak Tahap 5.
 */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
/** Host Digivit untuk validasi link di teks undangan (F-WAQ-63). */
export const APP_HOST = new URL(APP_URL).hostname;

/** Link undangan umum tanpa nama tamu, RSVP, maupun QR. */
export const publicInvitationLink = (slug: string) => `${APP_URL}/i/${slug}`;
/** Link pribadi tamu: undangan lengkap bernama + RSVP + QR; halaman QR sederhana bila belum terbit. */
export const guestLink = (code: string) => `${APP_URL}/g/${code}`;
/** {link_undangan} di pesan WhatsApp = link pribadi /g/[kode] (keputusan founder Tahap 5). */
export const invitationLink = (code: string) => guestLink(code);
/** Link akses usher (PRD U1), dipasangkan dengan PIN. */
export const usherLink = (token: string) => `${APP_URL}/u/${token}`;
/** Link lihat-saja klien (PRD 12.3 /c/[token]). */
export const clientLink = (token: string) => `${APP_URL}/c/${token}`;
/** Form walk-in umum (PRD T4). */
export const walkinLink = (token: string) => `${APP_URL}/w/${token}`;
