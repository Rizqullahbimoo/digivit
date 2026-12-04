/**
 * Model data domain Digivit — cermin tabel PRD 11.2 (camelCase).
 * Dipakai bersama oleh repository mock (sekarang) dan Supabase (nanti).
 * Semua waktu = string ISO UTC.
 */
import type {
  BroadcastStatus,
  CheckinStatus,
  DeliveryStatus,
  DpResolution,
  InvitationStatus,
  OrderStatus,
  PaymentStatus,
  PaymentTransactionStatus,
  RsvpStatus,
} from "@/lib/status";
import type { EventTimezone } from "@/lib/format";

export type ISODate = string;

export type EventType = "wedding" | "formal" | "other";
export type EventLifecycle = "draft" | "active" | "finished" | "archived";

export type EventSettings = {
  defaultCompanions: number;
  walkinPhotoRequired: boolean;
  selfWalkinEnabled: boolean;
};

export type DigivitEvent = {
  id: string;
  vendorId: string;
  orderId: string | null;
  name: string;
  type: EventType;
  startsAt: ISODate;
  endsAt: ISODate | null;
  timezone: EventTimezone;
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  clientName: string;
  clientContact: string;
  status: EventLifecycle;
  settings: EventSettings;
  walkinToken: string;
  createdAt: ISODate;
  updatedAt: ISODate;
};

export type GuestCategory = { id: string; eventId: string; name: string; color: CategoryColor };
export type CategoryColor = "navy" | "gold" | "success" | "info" | "warning" | "neutral";

export type Guest = {
  id: string;
  eventId: string;
  categoryId: string | null;
  code: string;
  name: string;
  institution: string | null;
  phone: string | null;
  email: string | null;
  maxCompanions: number;
  source: "invited" | "walkin";
  consentAt: ISODate | null;
  photoId: string | null;
  notes: string | null;
  createdAt: ISODate;
  updatedAt: ISODate;
};

export type Rsvp = {
  guestId: string;
  status: RsvpStatus;
  companions: number;
  respondedAt: ISODate | null;
};

export type Checkin = {
  id: string;
  eventId: string;
  guestId: string;
  usherAccessId: string | null;
  checkedInAt: ISODate;
  recordedAt: ISODate;
  method: "qr" | "manual_search" | "walkin_form";
  companionsPresent: number | null;
  deviceId: string;
  wasOffline: boolean;
  status: CheckinStatus;
  cancelledBy: string | null;
  cancelledAt: ISODate | null;
  /** ID unik buatan perangkat (sinkronisasi idempoten, PRD 9.4); null untuk data lama/admin. */
  clientRef: string | null;
};

/** Foto selfie walk-in. Produksi: bucket privat + signed URL berumur pendek (CLAUDE.md). */
export type GuestPhoto = {
  id: string;
  guestId: string;
  mime: string;
  dataBase64: string;
  createdAt: ISODate;
};

export type UsherAccess = {
  id: string;
  eventId: string;
  label: string;
  token: string;
  pinHash: string;
  validFrom: ISODate;
  validUntil: ISODate;
  revokedAt: ISODate | null;
  createdAt: ISODate;
};

export type ClientAccess = {
  id: string;
  eventId: string;
  token: string;
  canDownload: boolean;
  hidePhone: boolean;
  revokedAt: ISODate | null;
  createdAt: ISODate;
};

export type TemplateId =
  | "elegant-classic"
  | "modern-minimalist"
  | "floral-rustic"
  | "formal-corporate"
  | "adat-nusantara";

export type InvitationTemplate = {
  id: TemplateId;
  name: string;
  category: "wedding" | "formal" | "general";
  mood: string;
  description: string;
  palettes: TemplatePalette[];
};

/**
 * Palet berperan (bukan daftar warna bebas) agar kontras teks terjaga:
 * `onPrimary` di atas `primary`, `ink` di atas `background`.
 */
export type TemplatePalette = {
  id: string;
  name: string;
  primary: string;
  onPrimary: string;
  accent: string;
  secondary: string;
  background: string;
  ink: string;
};

export type InvitationContent = {
  title: string;
  hosts: string; // nama pasangan / penyelenggara
  greeting: string;
  paletteId: string;
  sessions: { id: string; name: string; startsAt: ISODate; place: string }[];
  extraInfo: string;
};

export type Invitation = {
  id: string;
  eventId: string;
  templateId: TemplateId;
  content: InvitationContent;
  rsvpDeadline: ISODate | null;
  status: InvitationStatus;
  publishedAt: ISODate | null;
  updatedAt: ISODate;
};

export type Package = {
  id: string;
  vendorId: string;
  name: string;
  description: string;
  maxInvites: number;
  features: string[];
  price: number;
  isActive: boolean;
  isRecommended: boolean;
  sortOrder: number;
};

export type PackageSnapshot = Pick<Package, "id" | "name" | "maxInvites" | "features" | "price">;

export type Client = {
  id: string;
  vendorId: string;
  name: string;
  phone: string;
  email: string;
  institution: string | null;
  /** Akun portal klien (keputusan founder 2026-12-04: email + kata sandi). null = belum punya akun. */
  passwordHash: string | null;
  createdAt: ISODate;
};

/** Token atur ulang kata sandi sekali pakai. Disimpan hash-nya saja. */
export type PasswordReset = {
  id: string;
  clientId: string;
  tokenHash: string;
  expiresAt: ISODate;
  usedAt: ISODate | null;
  createdAt: ISODate;
};

/** Sesi acara tambahan (mis. akad & resepsi). Sesi pertama = `startsAt` pesanan. */
export type OrderSession = { name: string; startsAt: ISODate; place: string };

/** Foto untuk undangan yang diunggah klien saat memesan (PRD US-K04). DEMO: di memori. */
export type OrderPhoto = {
  id: string;
  clientId: string;
  orderId: string | null;
  draftId: string | null;
  mime: string;
  dataBase64: string;
  createdAt: ISODate;
};

/**
 * Draf form pemesanan klien (PRD F-ORD-02: tersimpan otomatis). Pesanan baru dibuat
 * (Draf → Menunggu DP) saat form dikirim, sehingga draf tidak mengotori antrean admin.
 */
export type OrderDraft = {
  id: string;
  clientId: string;
  step: number;
  data: OrderFormDraftData;
  createdAt: ISODate;
  updatedAt: ISODate;
};

export type OrderFormDraftData = {
  booker: { name: string; email: string; phone: string; institution: string };
  event: {
    name: string;
    type: EventType | "";
    date: string; // YYYY-MM-DD, waktu lokal acara
    time: string; // HH:MM
    timezone: EventTimezone;
    venueName: string;
    venueAddress: string;
    mapUrl: string;
    notes: string;
    sessions: { name: string; date: string; time: string; place: string }[];
  };
  packageId: string;
  templateId: TemplateId | "";
  photoIds: string[];
  guests: DraftGuest[];
};

export type OrderEventDetails = {
  name: string;
  type: EventType;
  startsAt: ISODate;
  timezone: EventTimezone;
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  notes: string;
  /** Sesi tambahan selain sesi utama (opsional). */
  sessions?: OrderSession[];
};

export type DraftGuest = {
  name: string;
  phone: string | null;
  institution: string | null;
  category: string | null;
};

export type Order = {
  id: string;
  orderNumber: string;
  vendorId: string;
  clientId: string;
  packageId: string;
  packageSnapshot: PackageSnapshot;
  totalAmount: number;
  dpAmount: number;
  eventDetails: OrderEventDetails;
  requestedTemplateId: TemplateId | null;
  draftGuests: DraftGuest[];
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  resultsLocked: boolean;
  eventId: string | null;
  cancellationTermsAcceptedAt: ISODate | null;
  previewApprovedAt: ISODate | null;
  /** Jumlah permintaan revisi pratinjau oleh klien (maks. 3, keputusan founder 2026-12-04). */
  previewRevisionCount: number;
  adminNotes: string;
  isNew: boolean;
  /** F-ORD-09: pesanan dibuat admin atas nama klien. */
  createdBy: "client" | "admin";
  /** Siapa yang menghentikan pesanan (hanya untuk Ditolak/Dibatalkan). */
  stoppedBy: "client" | "vendor" | null;
  /** Nasib DP setelah pesanan dihentikan; null bila belum ada DP terverifikasi. */
  dpResolution: DpResolution | null;
  dpResolutionNote: string | null;
  dpResolvedBy: string | null;
  dpResolvedAt: ISODate | null;
  createdAt: ISODate;
  updatedAt: ISODate;
};

export type OrderStatusLog = {
  id: string;
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actor: "admin" | "klien" | "sistem";
  note: string | null;
  createdAt: ISODate;
};

export type Payment = {
  id: string;
  orderId: string;
  type: "dp" | "settlement";
  method: "qris_static" | "gateway";
  amount: number;
  dueAt: ISODate;
  finalDueAt: ISODate | null; // batas akhir (pelunasan: H+1)
  proofUploaded: boolean;
  gatewayRef: string | null;
  status: PaymentTransactionStatus;
  rejectionReason: string | null;
  confirmedBy: string | null;
  confirmedAt: ISODate | null;
  createdAt: ISODate;
};

/** Bukti bayar QRIS statis. Produksi: bucket privat + signed URL berumur pendek. */
export type PaymentProof = {
  id: string;
  paymentId: string;
  mime: string;
  dataBase64: string;
  createdAt: ISODate;
};

/**
 * Transaksi di payment gateway (Midtrans `order_id`). Satu tagihan bisa punya beberapa
 * percobaan; tagihan baru lunas hanya dari notifikasi bertanda tangan valid.
 */
export type GatewayTransaction = {
  id: string; // order_id di gateway, mis. DGV-2612-0001-DP-1
  paymentId: string;
  amount: number;
  status: "pending" | "paid" | "expired" | "failed";
  createdAt: ISODate;
  updatedAt: ISODate;
};

export type Invoice = {
  id: string;
  invoiceNumber: string;
  orderId: string;
  paymentId: string | null;
  type: "dp" | "settlement";
  amount: number;
  dueAt: ISODate;
  status: "unpaid" | "paid" | "void";
  issuedAt: ISODate;
  paidAt: ISODate | null;
};

export type Broadcast = {
  id: string;
  eventId: string;
  channel: "whatsapp_api" | "whatsapp_manual" | "email";
  providerTemplateName: string;
  messageBody: string;
  scheduledAt: ISODate | null;
  status: BroadcastStatus;
  createdBy: string;
  createdAt: ISODate;
};

export type BroadcastRecipient = {
  broadcastId: string;
  guestId: string;
  status: DeliveryStatus;
  providerMessageId: string | null;
  error: string | null;
  sentAt: ISODate | null;
};

export type AuditLog = {
  id: string;
  eventId: string | null;
  orderId: string | null;
  actor: string;
  action: string;
  summary: string;
  createdAt: ISODate;
};

export type VendorSettings = {
  vendorName: string;
  /** Alamat usaha, dicantumkan di invoice (keputusan founder 2026-12-05). */
  vendorAddress: string;
  /** NPWP opsional; kosong = tidak dicantumkan (usaha belum PKP). */
  vendorNpwp: string;
  adminName: string;
  adminEmail: string;
  contactWhatsapp: string;
  bankAccounts: { bank: string; number: string; holder: string }[];
  qrisMerchantName: string;
};

/** Hasil aksi server untuk ditampilkan sebagai toast. */
export type ActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };
