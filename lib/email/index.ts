import "server-only";

/**
 * Email transaksional (keputusan founder 2026-12-08: Resend, bermerek Digivit).
 * Penyedia: Resend bila RESEND_API_KEY + EMAIL_FROM diisi; selain itu DEMO = hanya dicatat di
 * log server (tim meneruskan link secara manual). Isi email tidak pernah dikirim ke browser.
 */

export type EmailMessage = { to: string; subject: string; text: string; html: string };

export interface EmailService {
  readonly provider: "resend" | "log";
  send(msg: EmailMessage): Promise<void>;
}

const resend = (apiKey: string, from: string): EmailService => ({
  provider: "resend",
  async send(msg) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, text: msg.text, html: msg.html }),
    });
    if (!res.ok) throw new Error(`Email gagal dikirim (Resend ${res.status}).`);
  },
});

/** DEMO: belum ada penyedia; email dicatat di log server. */
const logOnly: EmailService = {
  provider: "log",
  async send(msg) {
    console.info(`[email DEMO, belum terkirim] ke ${msg.to} — ${msg.subject}\n${msg.text}`);
  },
};

let override: EmailService | null = null;
/** Hanya untuk tes. */
export function setEmailServiceForTests(s: EmailService | null) {
  override = s;
}

export function emailService(): EmailService {
  if (override) return override;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  return key && from ? resend(key, from) : logOnly;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Email atur ulang kata sandi akun klien. */
export function passwordResetEmail(input: { to: string; name: string; link: string; validFor: string; brand: string }): EmailMessage {
  const subject = `Atur ulang kata sandi ${input.brand}`;
  const text = [
    `Halo ${input.name},`,
    "",
    `Kami menerima permintaan atur ulang kata sandi akun ${input.brand} Anda. Buka link berikut untuk membuat kata sandi baru (berlaku ${input.validFor}, sekali pakai):`,
    input.link,
    "",
    "Bila Anda tidak meminta ini, abaikan email ini. Kata sandi Anda tidak berubah.",
  ].join("\n");
  const html = `<p>Halo ${escapeHtml(input.name)},</p>
<p>Kami menerima permintaan atur ulang kata sandi akun ${escapeHtml(input.brand)} Anda. Buka link berikut untuk membuat kata sandi baru (berlaku ${escapeHtml(input.validFor)}, sekali pakai):</p>
<p><a href="${escapeHtml(input.link)}">Atur kata sandi baru</a></p>
<p>Bila Anda tidak meminta ini, abaikan email ini. Kata sandi Anda tidak berubah.</p>`;
  return { to: input.to, subject, text, html };
}
