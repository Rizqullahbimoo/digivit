/**
 * MessagingService — satu-satunya pintu pengiriman undangan (CLAUDE.md).
 * Penyedia WhatsApp belum diputuskan founder; implementasi saat ini adalah MOCK
 * yang tidak mengirim pesan apa pun. Penyedia nyata (Meta Cloud API / BSP)
 * ditambahkan sebagai implementasi baru tanpa mengubah UI atau logika lain.
 */

export type OutgoingMessage = {
  /** Nomor tujuan format 62… (sudah dinormalisasi). */
  to: string;
  /** Nama template yang disetujui penyedia. */
  templateName: string;
  /** Isi pesan final (sudah diisi variabel) — untuk pratinjau & log. */
  body: string;
};

export type SendResult =
  | { accepted: true; providerMessageId: string }
  | { accepted: false; error: string };

export interface MessagingService {
  readonly providerName: string;
  readonly isMock: boolean;
  send(message: OutgoingMessage): Promise<SendResult>;
}

/**
 * Mock: menerima pesan tanpa mengirim. Status yang dihasilkan hanya "diterima penyedia"
 * (sent) — tidak pernah "diterima/dibaca" karena tidak ada konfirmasi nyata.
 */
class MockMessagingService implements MessagingService {
  readonly providerName = "Mock (DEMO — tidak mengirim pesan)";
  readonly isMock = true;
  private seq = 0;

  async send(message: OutgoingMessage): Promise<SendResult> {
    if (!/^628\d{8,11}$/.test(message.to)) {
      return { accepted: false, error: "Nomor tidak valid untuk WhatsApp." };
    }
    this.seq += 1;
    return { accepted: true, providerMessageId: `mock-${Date.now().toString(36)}-${this.seq}` };
  }
}

let instance: MessagingService | null = null;

export function getMessagingService(): MessagingService {
  if (!instance) {
    const provider = process.env.MESSAGING_PROVIDER ?? "mock";
    if (provider !== "mock") {
      throw new Error(`Penyedia pesan "${provider}" belum diimplementasikan.`);
    }
    instance = new MockMessagingService();
  }
  return instance;
}

export { DEFAULT_MESSAGE_TEMPLATE, fillMessage } from "./template";
