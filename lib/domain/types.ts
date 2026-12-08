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
  SendSessionStatus,
  WaTextStatus,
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
  /** Kalimat pembuka pemberitahuan awal WhatsApp (F-WAQ-61), dipilih admin. Bawaan: netral. */
  noticeOpening: NoticeOpening;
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
  /** Selfie walk-in di bucket privat `guest-photos` (path Storage). */
  photoPath: string | null;
  notes: string | null;
  createdAt: ISODate;
  updatedAt: ISODate;
};

export type Rsvp = {
  guestId: string;
  status: RsvpStatus;
  companions: number;
  respondedAt: ISODate | null;
  /** Pesan opsional untuk penyelenggara (maks. 300). Hanya dilihat klien & admin, tidak publik. */
  message: string | null;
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
  /** Khusus Adat/Nusantara: palet milik budaya tertentu (lihat templates/undangan/adat-nusantara/cultures.ts). */
  culture?: string;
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
  /** Jadwal: akad/resepsi untuk wedding, agenda untuk corporate (prompt desain 9.1). */
  sessions: { id: string; name: string; startsAt: ISODate; place: string }[];
  extraInfo: string;
  /** Mempelai (wedding, opsional): nama lengkap + keterangan (mis. "Putri dari Bpk. ... & Ibu ..."). */
  couple: { name: string; detail: string }[];
  /** Foto dari unggahan klien di form pemesanan (OrderPhoto.id). */
  coverPhotoId: string | null;
  galleryPhotoIds: string[];
  /** Logo penyelenggara (template corporate). */
  logoPhotoId: string | null;
  /**
   * Musik latar: id file yang diunggah admin untuk acara ini (InvitationMusicFile), atau lagu
   * DEMO bawaan (config/music.ts). null = tanpa musik (sesuai permintaan klien). Diputar otomatis saat tamu membuka undangan.
   */
  musicId: string | null;
  /** Khusus Adat/Nusantara: tema budaya (jawa, sunda, minang, aceh, lampung, batak). Motif tidak dicampur. */
  cultureId: string | null;
};

export type Invitation = {
  id: string;
  eventId: string;
  /** Slug link umum /i/[slug] (tanpa nama/QR tamu). Diakhiri potongan acak agar tidak mudah ditebak. */
  slug: string;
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
  /** Akun Supabase Auth (saat DATA_STORE=supabase). null = belum punya akun / mode DEMO. */
  authUserId: string | null;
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
export type MusicRequest = {
  wanted: boolean;
  /** Judul/permintaan lagu dari klien (opsional, maks. 200). */
  note: string;
};

/**
 * File musik latar yang diunggah admin untuk satu acara (padanan bucket privat). Diputar tamu
 * hanya bila dipakai undangan yang terbit. Admin memastikan izin/lisensi lagu.
 */
export type InvitationMusicFile = {
  id: string;
  eventId: string;
  title: string;
  mime: string;
  size: number;
  /** Path di bucket privat `invitation-music`. */
  storagePath: string;
  uploadedBy: string;
  createdAt: ISODate;
};

export type OrderPhoto = {
  id: string;
  clientId: string;
  orderId: string | null;
  draftId: string | null;
  mime: string;
  /** Path di bucket privat `order-photos`. */
  storagePath: string;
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
  /** Budaya untuk template Adat/Nusantara ("" bila template lain). */
  cultureId: string;
  /** Musik latar: wanted null = belum memilih. */
  music: { wanted: boolean | null; note: string };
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
  /** Budaya pilihan klien bila template Adat/Nusantara; null = bukan adat / belum memilih. */
  requestedCultureId: string | null;
  /** Permintaan musik latar dari form pemesanan; null = pesanan lama (belum ditanyakan). */
  musicRequest: MusicRequest | null;
  draftGuests: DraftGuest[];
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  resultsLocked: boolean;
  eventId: string | null;
  cancellationTermsAcceptedAt: ISODate | null;
  previewApprovedAt: ISODate | null;
  /** Jumlah permintaan revisi pratinjau oleh klien (maks. 3, keputusan founder 2026-12-04). */
  previewRevisionCount: number;
  /** Teks undangan WhatsApp pilihan klien (Tahap 4b, F-WAQ-02/04). */
  wa: OrderWaText;
  /** Klausul pengiriman WhatsApp 7.4 (draf) disetujui di form pemesanan; null = belum/pesanan lama. */
  waClauseAcceptedAt: ISODate | null;
  /** Persetujuan klausul 7.4 di luar portal, dicatat admin. Tidak pernah diisi mundur otomatis. */
  waClauseRecord: WaClauseRecord | null;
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
  /** Path di bucket privat `payment-proofs`. */
  storagePath: string;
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

export type NoticeOpening = "neutral" | "islami" | "formal";

export type WaClauseVia = "whatsapp" | "in_person" | "other";

/** Persetujuan klausul 7.4 yang diberikan klien di luar portal (keputusan founder 2026-12-05). */
export type WaClauseRecord = {
  via: WaClauseVia;
  /** Tanggal persetujuan (YYYY-MM-DD, kalender zona waktu acara). */
  agreedOn: string;
  note: string;
  recordedBy: string;
  recordedAt: ISODate;
};

export type OrderWaText = {
  templateId: string | null;
  text: string;
  status: WaTextStatus;
  /** Catatan admin saat meminta perubahan. */
  note: string | null;
  submittedAt: ISODate | null;
  approvedAt: ISODate | null;
  approvedBy: string | null;
};

/** Teks undangan bawaan (F-WAQ-01, tabel message_templates). */
export type MessageTemplate = {
  id: string;
  title: string;
  body: string;
  active: boolean;
  sortOrder: number;
  updatedAt: ISODate;
};

/** Aturan batas kirim per antrian (bagian 6). Detik. */
export type SendRules = {
  batchSize: number;
  delayMinSec: number;
  delayJitterSec: number;
  breakMinSec: number;
  breakJitterSec: number;
  dailyLimit: number;
  failStreakLimit: number;
  /** Akun klien baru/jarang dipakai: batas harian 100, batch 30. */
  newAccount: boolean;
};

/** Ritme kirim satu "jalur" (sesi tim atau klien kirim sendiri). */
export type SendPace = {
  lastAt: ISODate | null;
  nextAllowedAt: ISODate | null;
  batchNo: number;
  batchCount: number;
  breakUntil: ISODate | null;
  failStreak: number;
  pausedAt: ISODate | null;
};

/**
 * Broadcast. Kanal `whatsapp_manual` = Antrian Kirim (Tahap 4b): satu per acara, teks dari
 * pilihan klien, dikirim manusia. Kanal API tetap di backlog.
 */
export type Broadcast = {
  id: string;
  eventId: string;
  channel: "whatsapp_api" | "whatsapp_manual" | "email";
  providerTemplateName: string;
  /** Teks pesan (dengan variabel untuk kanal manual). */
  messageBody: string;
  /** Teks jenis "pengingat" untuk kirim ulang (kanal manual). */
  reminderBody: string;
  messageTextLockedAt: ISODate | null;
  rules: SendRules;
  /** F-WAQ-40: klien boleh mengirim sendiri (tamu yang ditugaskan ke klien). */
  clientSelfSend: boolean;
  clientPace: SendPace;
  /** Sapaan bawaan per kategori (F-WAQ-07). */
  salutationByCategory: Record<string, string>;
  /** Riwayat perubahan teks setelah dikunci (F-WAQ-04). */
  textHistory: { at: ISODate; by: string; reason: string; kind: "invitation" | "reminder" }[];
  scheduledAt: ISODate | null;
  status: BroadcastStatus;
  createdBy: string;
  createdAt: ISODate;
};

export type FailReason = "not_on_whatsapp" | "wrong_number" | "not_sent" | "other";

export type BroadcastRecipient = {
  id: string;
  broadcastId: string;
  /** Tamu utama. */
  guestId: string;
  /** F-WAQ-12: tamu lain dengan nomor sama yang digabung ke satu pesan. */
  mergedGuestIds: string[];
  status: DeliveryStatus;
  providerMessageId: string | null;
  error: string | null;
  sentAt: ISODate | null;
  /* ---- kanal manual ---- */
  failReason: FailReason | null;
  sender: "team" | "client" | null;
  /** Bagian siapa: tim (standar) atau klien (kirim sendiri). */
  assignedTo: "team" | "client";
  sentBy: string | null;
  sessionId: string | null;
  batchNo: number | null;
  attempt: number;
  kind: "invitation" | "reminder";
  phoneUsed: string | null;
  salutation: string | null;
  lockedBy: string | null;
  lockedUntil: ISODate | null;
  claimedAt: ISODate | null;
  /** Admin meminta klien mengoreksi nomor (F-WAQ-21). */
  correctionRequestedAt: ISODate | null;
  updatedAt: ISODate;
};

/** Jejak setiap konfirmasi kirim (riwayat, batas harian per nomor klien). */
export type SendLog = {
  id: string;
  recipientId: string;
  broadcastId: string;
  eventId: string;
  clientKey: string;
  status: "sent" | "failed";
  failReason: FailReason | null;
  sender: "team" | "client";
  actor: string;
  sessionId: string | null;
  batchNo: number;
  attempt: number;
  kind: "invitation" | "reminder";
  phoneUsed: string | null;
  at: ISODate;
};

export type SendSession = {
  id: string;
  eventId: string;
  broadcastId: string;
  operator: string;
  deviceLabel: string;
  status: SendSessionStatus;
  scheduledAt: ISODate | null;
  startedAt: ISODate | null;
  endedAt: ISODate | null;
  sentCount: number;
  failedCount: number;
  pace: SendPace;
  pausedReason: string | null;
  logoutChecklist: { loggedOut: boolean; clientConfirmed: boolean; profileCleaned: boolean; at: ISODate } | null;
};

/** Pembukaan link pribadi tamu (F-WAQ-50). Pencatatan dibangun di Tahap 5. */
export type InvitationOpen = {
  guestId: string;
  firstOpenedAt: ISODate;
  lastOpenedAt: ISODate;
  openCount: number;
};

/** Buka kunci batas harian oleh admin (tercatat di audit). */
export type DailyLimitUnlock = { clientKey: string; date: string; reason: string; by: string; at: ISODate };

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
