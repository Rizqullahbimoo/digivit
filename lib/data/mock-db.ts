import "server-only";
import type {
  AuditLog,
  Broadcast,
  BroadcastRecipient,
  Checkin,
  Client,
  ClientAccess,
  DailyLimitUnlock,
  InvitationOpen,
  MessageTemplate,
  SendLog,
  SendSession,
  DigivitEvent,
  Guest,
  GuestCategory,
  GuestPhoto,
  InvitationMusicFile,
  Invitation,
  GatewayTransaction,
  Invoice,
  Order,
  OrderDraft,
  OrderPhoto,
  OrderStatusLog,
  Package,
  PasswordReset,
  Payment,
  PaymentProof,
  Rsvp,
  UsherAccess,
  VendorSettings,
} from "@/lib/domain/types";
import { buildSeed } from "./seed";

/**
 * BASIS DATA DEMO di memori server — BUKAN PRODUKSI.
 * Data hilang saat server dimulai ulang. Akan diganti Supabase (lihat lib/data/repo.ts).
 */
export type MockDb = {
  vendorId: string;
  settings: VendorSettings;
  packages: Package[];
  clients: Client[];
  orders: Order[];
  orderLogs: OrderStatusLog[];
  payments: Payment[];
  invoices: Invoice[];
  paymentProofs: PaymentProof[];
  gatewayTransactions: GatewayTransaction[];
  /** Notifikasi gateway yang sudah diproses (idempoten): `${order_id}:${transaction_status}`. */
  processedNotifications: string[];
  orderDrafts: OrderDraft[];
  orderPhotos: OrderPhoto[];
  /** File musik latar unggahan admin (DEMO: base64 di memori). */
  invitationMusic: InvitationMusicFile[];
  passwordResets: PasswordReset[];
  events: DigivitEvent[];
  categories: GuestCategory[];
  guests: Guest[];
  rsvps: Rsvp[];
  checkins: Checkin[];
  photos: GuestPhoto[];
  ushers: UsherAccess[];
  clientAccess: ClientAccess[];
  invitations: Invitation[];
  broadcasts: Broadcast[];
  recipients: BroadcastRecipient[];
  /* Antrian Kirim WhatsApp (Tahap 4b) */
  messageTemplates: MessageTemplate[];
  sendSessions: SendSession[];
  sendLogs: SendLog[];
  invitationOpens: InvitationOpen[];
  dailyUnlocks: DailyLimitUnlock[];
  audit: AuditLog[];
  seq: { order: number; invoice: number };
};

const g = globalThis as typeof globalThis & { __digivitMockDb?: MockDb };

export function db(): MockDb {
  if (!g.__digivitMockDb) g.__digivitMockDb = buildSeed(new Date());
  return g.__digivitMockDb;
}

export function resetDb() {
  g.__digivitMockDb = buildSeed(new Date());
}
