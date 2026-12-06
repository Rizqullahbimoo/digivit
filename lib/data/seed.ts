/**
 * SEED DATA DEMO — fiktif seluruhnya. Nama, nomor, acara, dan harga tidak mewakili
 * orang, instansi, atau harga paket sungguhan. Tanggal dibuat relatif terhadap waktu server
 * dimulai agar dashboard selalu terlihat "hidup".
 */
import { DEMO_CLIENT_PASSWORD, DEMO_USHER_TOKEN, DEMO_WALKIN_TOKEN } from "@/config/demo";
import { hashPassword } from "@/lib/domain/password";
import { DEMO_PACKAGES } from "@/config/demo";
import { readFileSync } from "node:fs";
import path from "node:path";
import { generateAccessToken, generateGuestCode, generateInvitationSlug, hashPin } from "@/lib/domain/codes";
import { endOfLocalDay } from "@/lib/domain/dates";
import { computeDp, settlementDueDates } from "@/lib/domain/payments";
import { DEFAULT_REMINDER_BODY, DEMO_MESSAGE_TEMPLATES } from "@/config/whatsapp";
import { DEFAULT_RULES, EMPTY_PACE } from "@/lib/domain/send-queue";
import type {
  CategoryColor,
  Checkin,
  DigivitEvent,
  EventType,
  Guest,
  Invitation,
  Order,
  OrderStatusLog,
  TemplateId,
} from "@/lib/domain/types";
import type { DeliveryStatus, OrderStatus, PaymentStatus } from "@/lib/status";
import type { MockDb } from "./mock-db";

const H = 3600_000;

/** Foto DEMO dari public/demo/foto (dibuat scripts/generate-demo-photos.mjs). Dibaca sekali. */
const demoPhotoCache = new Map<string, string>();
function demoPhoto(file: string) {
  let b = demoPhotoCache.get(file);
  if (!b) {
    try {
      b = readFileSync(path.join(process.cwd(), "public", "demo", "foto", `${file}.webp`)).toString("base64");
    } catch {
      b = "";
    }
    demoPhotoCache.set(file, b);
  }
  return b;
}
const D = 24 * H;

/** PRNG deterministik agar data demo stabil antar restart. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DEMO_RSVP_MESSAGES = ["Selamat! Semoga acaranya lancar. (DEMO)", "Insya Allah hadir bersama keluarga. (DEMO)", "Terima kasih undangannya, sampai jumpa! (DEMO)", "Mohon maaf datang agak terlambat. (DEMO)"];

const FIRST = ["Ahmad", "Siti", "Budi", "Dewi", "Rizky", "Putri", "Agus", "Rina", "Hendra", "Maya", "Fajar", "Lestari", "Yoga", "Nadia", "Teguh", "Ayu", "Irfan", "Wulan", "Bayu", "Citra", "Dimas", "Intan", "Galih", "Sari", "Reza", "Fitri", "Arif", "Nurul", "Eko", "Melati"];
const LAST = ["Santoso", "Wijaya", "Pratama", "Lestari", "Hidayat", "Saputra", "Kurniawan", "Nugroho", "Rahmawati", "Setiawan", "Permata", "Hakim", "Susanto", "Utami", "Gunawan", "Siregar", "Nasution", "Halim", "Purnama", "Wibowo"];
const INST = ["PT Contoh Sejahtera", "CV Demo Abadi", "Universitas Contoh", "Dinas Contoh Kota", "Yayasan Demo", "Bank Contoh", null, null, null];

type OrderSeed = {
  key: string;
  status: OrderStatus;
  payment: PaymentStatus;
  dayOffset: number;
  hour: number; // jam lokal WIB
  name: string;
  type: EventType;
  client: number;
  pkg: number;
  template: TemplateId;
  venue: [string, string];
  guests: number;
  isNew?: boolean;
  dpMethod?: "gateway" | "qris_static";
  dpProofPending?: boolean;
  settlement?: "none" | "pending_gateway" | "pending_qris" | "paid";
  event?: boolean;
  createdDaysAgo: number;
  note?: string;
};

const ORDERS: OrderSeed[] = [
  { key: "o1", status: "awaiting_verification", payment: "unpaid", dayOffset: 30, hour: 11, name: "Pernikahan Anisa & Bima (DEMO)", type: "wedding", client: 0, pkg: 0, template: "elegant-classic", venue: ["Gedung Serbaguna Contoh", "Jl. Contoh Raya No. 1, Jakarta Selatan"], guests: 180, isNew: true, dpMethod: "qris_static", dpProofPending: true, createdDaysAgo: 1 },
  { key: "o2", status: "awaiting_verification", payment: "dp", dayOffset: 20, hour: 8, name: "Seminar Nasional Demo 2026", type: "formal", client: 1, pkg: 2, template: "formal-corporate", venue: ["Aula Universitas Contoh", "Jl. Pendidikan No. 10, Bandung"], guests: 240, isNew: true, dpMethod: "gateway", createdDaysAgo: 0 },
  { key: "o3", status: "awaiting_dp", payment: "unpaid", dayOffset: 45, hour: 10, name: "Syukuran Rumah Baru (DEMO)", type: "other", client: 2, pkg: 1, template: "modern-minimalist", venue: ["Kediaman Keluarga Demo", "Perumahan Contoh Blok A2, Depok"], guests: 60, createdDaysAgo: 0 },
  { key: "o4", status: "needs_revision", payment: "dp", dayOffset: 25, hour: 9, name: "Workshop Kepemimpinan Demo", type: "formal", client: 3, pkg: 1, template: "formal-corporate", venue: ["Hotel Contoh Convention", "Jl. Sudirman Kav. 5, Jakarta"], guests: 90, dpMethod: "gateway", createdDaysAgo: 4, note: "Daftar tamu memuat 12 nomor tidak valid. Mohon perbaiki sebelum diproses." },
  { key: "o5", status: "processing", payment: "dp", dayOffset: 14, hour: 18, name: "Gala Dinner Demo Sejahtera", type: "formal", client: 1, pkg: 0, template: "formal-corporate", venue: ["Ballroom Hotel Contoh", "Jl. Gatot Subroto No. 8, Jakarta"], guests: 150, dpMethod: "gateway", event: true, createdDaysAgo: 9 },
  { key: "o6", status: "awaiting_client_approval", payment: "dp", dayOffset: 10, hour: 11, name: "Pernikahan Citra & Dimas (DEMO)", type: "wedding", client: 4, pkg: 0, template: "floral-rustic", venue: ["Taman Contoh Garden", "Jl. Bunga No. 3, Bogor"], guests: 200, dpMethod: "qris_static", event: true, createdDaysAgo: 15 },
  { key: "o7", status: "ready_to_send", payment: "dp", dayOffset: 2, hour: 9, name: "Peresmian Kantor Cabang Demo", type: "formal", client: 5, pkg: 1, template: "formal-corporate", venue: ["Kantor Cabang Contoh", "Jl. Ahmad Yani No. 21, Surabaya"], guests: 80, dpMethod: "gateway", settlement: "pending_gateway", event: true, createdDaysAgo: 20 },
  { key: "o8", status: "sent", payment: "dp", dayOffset: 1, hour: 11, name: "Pernikahan Eka & Fajar (DEMO)", type: "wedding", client: 6, pkg: 0, template: "adat-nusantara", venue: ["Pendopo Contoh", "Jl. Keraton No. 7, Yogyakarta"], guests: 160, dpMethod: "gateway", settlement: "pending_qris", event: true, createdDaysAgo: 30 },
  { key: "o9", status: "ongoing", payment: "paid", dayOffset: 0, hour: -1, name: "Rapat Tahunan Demo 2026", type: "formal", client: 1, pkg: 2, template: "formal-corporate", venue: ["Hotel Contoh Convention", "Jl. Sudirman Kav. 5, Jakarta"], guests: 120, dpMethod: "gateway", settlement: "paid", event: true, createdDaysAgo: 35 },
  { key: "o10", status: "results_held", payment: "dp", dayOffset: -3, hour: 10, name: "Reuni Akbar Demo Angkatan 2006", type: "other", client: 7, pkg: 1, template: "modern-minimalist", venue: ["Gedung Alumni Contoh", "Jl. Kampus No. 2, Malang"], guests: 100, dpMethod: "qris_static", settlement: "none", event: true, createdDaysAgo: 40 },
  { key: "o11", status: "completed", payment: "paid", dayOffset: -12, hour: 19, name: "Launching Produk Demo X", type: "formal", client: 3, pkg: 0, template: "formal-corporate", venue: ["Atrium Mal Contoh", "Jl. Thamrin No. 1, Jakarta"], guests: 110, dpMethod: "gateway", settlement: "paid", event: true, createdDaysAgo: 50 },
  { key: "o12", status: "rejected", payment: "dp", dayOffset: 18, hour: 10, name: "Acara Uji Coba (DEMO)", type: "other", client: 2, pkg: 1, template: "modern-minimalist", venue: ["Lokasi Contoh", "Jakarta"], guests: 30, createdDaysAgo: 6, note: "Tanggal acara bentrok dengan kapasitas tim. Pesanan ditolak." },
  { key: "o13", status: "cancelled", payment: "dp", dayOffset: 22, hour: 10, name: "Pernikahan Gita & Hari (DEMO)", type: "wedding", client: 0, pkg: 1, template: "elegant-classic", venue: ["Gedung Contoh", "Bekasi"], guests: 100, dpMethod: "gateway", createdDaysAgo: 12, note: "Dibatalkan klien. DP hangus sesuai syarat yang disetujui." },
  { key: "o14", status: "expired", payment: "unpaid", dayOffset: 28, hour: 10, name: "Arisan Keluarga Demo", type: "other", client: 2, pkg: 1, template: "modern-minimalist", venue: ["Rumah Contoh", "Tangerang"], guests: 40, createdDaysAgo: 10 },
  { key: "o15", status: "draft", payment: "unpaid", dayOffset: 60, hour: 16, name: "Ulang Tahun Perusahaan Demo", type: "formal", client: 5, pkg: 2, template: "formal-corporate", venue: ["Belum ditentukan", "—"], guests: 0, createdDaysAgo: 0 },
];

/** Jalur status dari Draf hingga status akhir, untuk riwayat (mengikuti diagram PRD 4.3). */
const PATH: Record<OrderStatus, OrderStatus[]> = {
  draft: ["draft"],
  awaiting_dp: ["draft", "awaiting_dp"],
  awaiting_verification: ["draft", "awaiting_dp", "awaiting_verification"],
  needs_revision: ["draft", "awaiting_dp", "awaiting_verification", "needs_revision"],
  processing: ["draft", "awaiting_dp", "awaiting_verification", "processing"],
  awaiting_client_approval: ["draft", "awaiting_dp", "awaiting_verification", "processing", "awaiting_client_approval"],
  ready_to_send: ["draft", "awaiting_dp", "awaiting_verification", "processing", "awaiting_client_approval", "ready_to_send"],
  sent: ["draft", "awaiting_dp", "awaiting_verification", "processing", "awaiting_client_approval", "ready_to_send", "sent"],
  ongoing: ["draft", "awaiting_dp", "awaiting_verification", "processing", "awaiting_client_approval", "ready_to_send", "sent", "ongoing"],
  results_held: ["draft", "awaiting_dp", "awaiting_verification", "processing", "awaiting_client_approval", "ready_to_send", "sent", "ongoing", "results_held"],
  completed: ["draft", "awaiting_dp", "awaiting_verification", "processing", "awaiting_client_approval", "ready_to_send", "sent", "ongoing", "completed"],
  rejected: ["draft", "awaiting_dp", "awaiting_verification", "rejected"],
  cancelled: ["draft", "awaiting_dp", "awaiting_verification", "processing", "cancelled"],
  expired: ["draft", "awaiting_dp", "expired"],
};

const ACTOR: Partial<Record<OrderStatus, OrderStatusLog["actor"]>> = {
  draft: "klien",
  awaiting_dp: "sistem",
  awaiting_verification: "sistem",
  needs_revision: "admin",
  processing: "admin",
  awaiting_client_approval: "admin",
  ready_to_send: "klien",
  sent: "admin",
  ongoing: "sistem",
  results_held: "sistem",
  completed: "admin",
  rejected: "admin",
  cancelled: "klien",
  expired: "sistem",
};

export function buildSeed(now: Date): MockDb {
  const rand = rng(20261202);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const nowMs = now.getTime();
  const iso = (ms: number) => new Date(ms).toISOString();
  let idSeq = 0;
  const id = (p: string) => `${p}_${(++idSeq).toString(36).padStart(4, "0")}`;

  // Hari ini 00.00 WIB dalam UTC
  const todayWibMidnight = Date.parse(`${new Date(nowMs + 7 * H).toISOString().slice(0, 10)}T00:00:00Z`) - 7 * H;

  const vendorId = "vendor_digivit";
  const db: MockDb = {
    vendorId,
    settings: {
      vendorName: "Digivit",
      vendorAddress: "Jl. Contoh No. 1, Bandung (DEMO)",
      vendorNpwp: "",
      adminName: "Admin Digivit (DEMO)",
      adminEmail: "admin@contoh.digivit.id",
      contactWhatsapp: "6281200000000",
      bankAccounts: [{ bank: "Bank Contoh", number: "000-000-0000", holder: "Digivit (DEMO)" }],
      qrisMerchantName: "DIGIVIT (DEMO)",
    },
    packages: [
      ...DEMO_PACKAGES.map((p, i) => ({
        id: p.id,
        vendorId,
        name: p.name,
        description: p.description,
        maxInvites: p.maxInvites,
        features: [...p.features],
        price: p.price,
        isActive: true,
        isRecommended: p.isRecommended,
        sortOrder: i + 1,
      })),
    ],
    clients: [],
    orders: [],
    orderLogs: [],
    payments: [],
    invoices: [],
    paymentProofs: [],
    gatewayTransactions: [],
    processedNotifications: [],
    orderDrafts: [],
    orderPhotos: [],
    invitationMusic: [],
    passwordResets: [],
    events: [],
    categories: [],
    guests: [],
    rsvps: [],
    checkins: [],
    photos: [],
    ushers: [],
    clientAccess: [],
    invitations: [],
    broadcasts: [],
    recipients: [],
    messageTemplates: DEMO_MESSAGE_TEMPLATES.map((t, i) => ({ ...t, active: true, sortOrder: i + 1, updatedAt: iso(nowMs - 30 * D) })),
    sendSessions: [],
    sendLogs: [],
    invitationOpens: [],
    dailyUnlocks: [],
    audit: [],
    seq: { order: 0, invoice: 0 },
  };

  const CLIENTS = [
    ["Keluarga Pratama (DEMO)", null],
    ["Panitia Seminar Demo", "Universitas Contoh"],
    ["Keluarga Wibowo (DEMO)", null],
    ["Bagian Humas Demo", "PT Contoh Sejahtera"],
    ["Keluarga Lestari (DEMO)", null],
    ["Sekretariat Demo", "Bank Contoh"],
    ["Keluarga Nugroho (DEMO)", null],
    ["Panitia Reuni Demo", null],
  ] as const;
  // DEMO: semua akun klien contoh memakai kata sandi DEMO_CLIENT_PASSWORD (satu hash cukup).
  const demoPasswordHash = hashPassword(DEMO_CLIENT_PASSWORD);
  db.clients = CLIENTS.map(([name, inst], i) => ({
    passwordHash: demoPasswordHash,
    id: `client_${i + 1}`,
    vendorId,
    name,
    institution: inst,
    phone: `628120000${String(1000 + i * 7).padStart(4, "0")}`,
    email: `klien${i + 1}@contoh.id`,
    createdAt: iso(nowMs - (60 - i) * D),
  }));

  const fakePhone = () => `62899${String(Math.floor(rand() * 1e8)).padStart(8, "0")}`;
  const guestName = () => `${pick(FIRST)} ${pick(LAST)}`;

  for (const s of ORDERS) {
    const pkg = db.packages[s.pkg];
    const createdAt = nowMs - s.createdDaysAgo * D - 3 * H;
    const startsAt =
      s.hour < 0 ? iso(nowMs - 2 * H) : iso(todayWibMidnight + s.dayOffset * D + s.hour * H);
    const orderId = `order_${s.key}`;
    db.seq.order += 1;
    const createdDate = new Date(createdAt);
    const orderNumber = `DGV-${String(createdDate.getUTCFullYear()).slice(2)}${String(createdDate.getUTCMonth() + 1).padStart(2, "0")}-${String(db.seq.order).padStart(4, "0")}`;

    const draftGuests = Array.from({ length: Math.min(s.guests, 25) }, () => ({
      name: guestName(),
      phone: fakePhone(),
      institution: pick(INST),
      category: pick(["VIP", "Keluarga", "Undangan"]),
    }));
    if (s.key === "o4") draftGuests.slice(0, 3).forEach((g) => (g.phone = "0812-34"));

    const order: Order = {
      id: orderId,
      orderNumber,
      vendorId,
      clientId: db.clients[s.client].id,
      packageId: pkg.id,
      packageSnapshot: { id: pkg.id, name: pkg.name, maxInvites: pkg.maxInvites, features: pkg.features, price: pkg.price },
      totalAmount: pkg.price,
      dpAmount: computeDp(pkg.price),
      eventDetails: {
        name: s.name,
        type: s.type,
        startsAt,
        timezone: "Asia/Jakarta",
        venueName: s.venue[0],
        venueAddress: s.venue[1],
        mapUrl: "https://maps.google.com/?q=Monas+Jakarta",
        notes: "",
      },
      requestedTemplateId: s.template,
      requestedCultureId: s.template === "adat-nusantara" ? "jawa" : null,
      musicRequest: s.type === "wedding" ? { wanted: true, note: "Instrumental lembut (DEMO)" } : { wanted: false, note: "" },
      draftGuests,
      status: s.status,
      paymentStatus: s.payment,
      resultsLocked: s.status === "results_held",
      eventId: null,
      cancellationTermsAcceptedAt: s.status === "draft" ? null : iso(createdAt + 10 * 60_000),
      previewApprovedAt: ["ready_to_send", "sent", "ongoing", "results_held", "completed"].includes(s.status)
        ? iso(createdAt + 6 * D)
        : null,
      previewRevisionCount: s.key === "o6" ? 1 : 0,
      // Teks undangan WhatsApp (Tahap 4b): pesanan Siap disebar ke atas sudah memilih & disetujui admin.
      wa: ["ready_to_send", "sent", "ongoing", "results_held", "completed"].includes(s.status)
        ? {
            templateId: s.type === "wedding" ? "wat_islami" : "wat_formal",
            text: DEMO_MESSAGE_TEMPLATES.find((t) => t.id === (s.type === "wedding" ? "wat_islami" : "wat_formal"))!.body,
            status: "approved",
            note: null,
            submittedAt: iso(createdAt + 6 * D),
            approvedAt: iso(createdAt + 6 * D + 2 * H),
            approvedBy: "Admin Digivit (DEMO)",
          }
        : { templateId: null, text: "", status: "none", note: null, submittedAt: null, approvedAt: null, approvedBy: null },
      waClauseAcceptedAt: s.status === "draft" || s.key === "o3" ? null : iso(createdAt + 10 * 60_000),
      // DEMO: o3 (dibuat admin) belum punya catatan persetujuan klausul; tidak diisi mundur.
      waClauseRecord: null,
      adminNotes: "",
      isNew: Boolean(s.isNew),
      createdBy: s.key === "o3" ? "admin" : "client",
      // o12 ditolak karena kapasitas tim (bukan salah klien) → DP perlu ditinjau; o13 dibatalkan klien → DP hangus.
      stoppedBy: s.status === "cancelled" ? "client" : s.status === "rejected" ? "vendor" : null,
      dpResolution: s.status === "cancelled" && s.payment !== "unpaid" ? "forfeited" : s.status === "rejected" && s.payment !== "unpaid" ? "needs_review" : null,
      dpResolutionNote: s.status === "cancelled" ? "Dibatalkan klien; DP hangus sesuai syarat layanan yang disetujui." : null,
      dpResolvedBy: s.status === "cancelled" ? "Sistem" : null,
      dpResolvedAt: s.status === "cancelled" ? iso(createdAt + 3 * D) : null,
      createdAt: iso(createdAt),
      updatedAt: iso(createdAt + 60_000),
    };

    // Riwayat status
    const path = PATH[s.status];
    path.forEach((st, i) => {
      const t = Math.min(createdAt + i * (s.createdDaysAgo > 2 ? D : H), nowMs - 60_000);
      db.orderLogs.push({
        id: id("log"),
        orderId,
        fromStatus: i === 0 ? null : path[i - 1],
        toStatus: st,
        actor: ACTOR[st] ?? "sistem",
        note: st === s.status && s.note ? s.note : st === "processing" ? "Data lengkap, pesanan disetujui." : null,
        createdAt: iso(t),
      });
      order.updatedAt = iso(t);
    });

    // Pembayaran DP
    if (s.status !== "draft") {
      db.seq.invoice += 1;
      const dpPaid = s.payment !== "unpaid" || s.status === "cancelled";
      const dpPayId = id("pay");
      const pending = s.dpProofPending;
      db.payments.push({
        id: dpPayId,
        orderId,
        type: "dp",
        method: s.dpMethod ?? "gateway",
        amount: order.dpAmount,
        dueAt: iso(createdAt + 2 * D),
        finalDueAt: null,
        proofUploaded: (s.dpMethod ?? "gateway") === "qris_static" && (dpPaid || Boolean(pending)),
        gatewayRef: (s.dpMethod ?? "gateway") === "gateway" && dpPaid ? `MT-DEMO-${db.seq.invoice}` : null,
        status: dpPaid ? "paid" : pending ? "awaiting_verification" : s.status === "expired" ? "expired" : "pending",
        rejectionReason: null,
        confirmedBy: dpPaid ? ((s.dpMethod ?? "gateway") === "gateway" ? "Webhook Midtrans (DEMO)" : "Admin Digivit (DEMO)") : null,
        confirmedAt: dpPaid ? iso(createdAt + 5 * H) : null,
        createdAt: iso(createdAt),
      });
      db.invoices.push({
        id: id("inv"),
        invoiceNumber: `INV/DGV/${createdDate.getUTCFullYear()}/${String(createdDate.getUTCMonth() + 1).padStart(2, "0")}/${String(db.seq.invoice).padStart(4, "0")}`,
        orderId,
        paymentId: dpPayId,
        type: "dp",
        amount: order.dpAmount,
        dueAt: iso(createdAt + 2 * D),
        status: dpPaid ? "paid" : s.status === "expired" ? "void" : "unpaid",
        issuedAt: iso(createdAt),
        paidAt: dpPaid ? iso(createdAt + 5 * H) : null,
      });

      // Pelunasan (dibuat setelah DP terverifikasi)
      if (dpPaid && s.status !== "cancelled" && s.status !== "rejected") {
        db.seq.invoice += 1;
        const due = settlementDueDates(startsAt, "Asia/Jakarta");
        const st = s.settlement ?? "none";
        const setPayId = id("pay");
        const paid = st === "paid";
        db.payments.push({
          id: setPayId,
          orderId,
          type: "settlement",
          method: st === "pending_qris" ? "qris_static" : "gateway",
          amount: order.totalAmount - order.dpAmount,
          dueAt: due.dueAt,
          finalDueAt: due.finalDueAt,
          proofUploaded: st === "pending_qris",
          gatewayRef: paid ? `MT-DEMO-${db.seq.invoice}` : null,
          status: paid ? "paid" : st === "pending_qris" ? "awaiting_verification" : "pending",
          rejectionReason: null,
          confirmedBy: paid ? "Webhook Midtrans (DEMO)" : null,
          confirmedAt: paid ? iso(Math.min(Date.parse(startsAt) - D, nowMs - H)) : null,
          createdAt: iso(createdAt + 6 * H),
        });
        db.invoices.push({
          id: id("inv"),
          invoiceNumber: `INV/DGV/${createdDate.getUTCFullYear()}/${String(createdDate.getUTCMonth() + 1).padStart(2, "0")}/${String(db.seq.invoice).padStart(4, "0")}`,
          orderId,
          paymentId: setPayId,
          type: "settlement",
          amount: order.totalAmount - order.dpAmount,
          dueAt: due.dueAt,
          status: paid ? "paid" : "unpaid",
          issuedAt: iso(createdAt + 6 * H),
          paidAt: paid ? iso(Math.min(Date.parse(startsAt) - D, nowMs - H)) : null,
        });
      }
    }

    db.orders.push(order);

    if (s.event) {
      const ev = makeEvent({
        orderId,
        name: s.name,
        type: s.type,
        startsAt,
        venue: s.venue,
        clientName: db.clients[s.client].name,
        clientContact: db.clients[s.client].phone,
        status: s.dayOffset < 0 ? "finished" : "active",
        createdAt: createdAt + D,
      });
      order.eventId = ev.id;
      seedGuests(ev, s.guests, s);
      seedInvitation(ev, s);
    }
  }

  // Acara yang dibuat admin langsung (tanpa pesanan portal)
  const standalone = makeEvent({
    orderId: null,
    name: "Pelatihan Internal Demo",
    type: "formal",
    startsAt: iso(todayWibMidnight + 40 * D + 9 * H),
    venue: ["Ruang Rapat Contoh", "Jl. Contoh No. 5, Jakarta"],
    clientName: "Klien Langsung (DEMO)",
    clientContact: "6281200009999",
    status: "draft",
    createdAt: nowMs - 2 * D,
  });
  seedGuests(standalone, 12, null);

  db.audit.push(
    { id: id("aud"), eventId: null, orderId: "order_o9", actor: "Webhook Midtrans (DEMO)", action: "payment_verified", summary: "Pelunasan DGV terverifikasi otomatis.", createdAt: iso(nowMs - 26 * H) },
    { id: id("aud"), eventId: null, orderId: "order_o6", actor: "Admin Digivit (DEMO)", action: "send_preview", summary: "Pratinjau undangan dikirim ke klien.", createdAt: iso(nowMs - 20 * H) },
  );

  applyDemoTokens(db);
  return db;

  // ---------- helpers ----------

  function makeEvent(p: {
    orderId: string | null;
    name: string;
    type: EventType;
    startsAt: string;
    venue: [string, string];
    clientName: string;
    clientContact: string;
    status: DigivitEvent["status"];
    createdAt: number;
  }): DigivitEvent {
    const ev: DigivitEvent = {
      id: id("evt"),
      vendorId,
      orderId: p.orderId,
      name: p.name,
      type: p.type,
      startsAt: p.startsAt,
      endsAt: iso(Date.parse(p.startsAt) + 4 * H),
      timezone: "Asia/Jakarta",
      venueName: p.venue[0],
      venueAddress: p.venue[1],
      mapUrl: "https://maps.google.com/?q=Monas+Jakarta",
      clientName: p.clientName,
      clientContact: p.clientContact,
      status: p.status,
      settings: { defaultCompanions: p.type === "wedding" ? 1 : 0, walkinPhotoRequired: false, selfWalkinEnabled: true },
      noticeOpening: "neutral",
      walkinToken: generateAccessToken(),
      createdAt: iso(p.createdAt),
      updatedAt: iso(p.createdAt),
    };
    db.events.push(ev);
    const cats: [string, CategoryColor][] =
      p.type === "wedding"
        ? [["VIP", "gold"], ["Keluarga", "navy"], ["Sahabat", "info"], ["Undangan Umum", "neutral"]]
        : [["VIP", "gold"], ["Pejabat", "navy"], ["Mitra", "info"], ["Peserta", "neutral"]];
    cats.forEach(([name, color]) => db.categories.push({ id: id("cat"), eventId: ev.id, name, color }));
    return ev;
  }

  function seedGuests(ev: DigivitEvent, count: number, s: OrderSeed | null) {
    const cats = db.categories.filter((c) => c.eventId === ev.id);
    const startMs = Date.parse(ev.startsAt);
    const isPastOrToday = startMs <= nowMs;
    const sent = s && ["sent", "ongoing", "results_held", "completed"].includes(s.status);
    // Antrian Kirim (whatsapp_manual) yang sudah selesai dikirim tim dalam satu sesi DEMO.
    const broadcastId = sent ? id("brd") : null;
    const sessionId = sent ? id("ses") : null;
    const sendStart = startMs - 9 * D;
    if (broadcastId && sessionId) {
      const order = db.orders.find((o) => o.id === ev.orderId);
      db.broadcasts.push({
        id: broadcastId,
        eventId: ev.id,
        channel: "whatsapp_manual",
        providerTemplateName: "",
        messageBody: order?.wa.text || DEMO_MESSAGE_TEMPLATES[0].body,
        reminderBody: DEFAULT_REMINDER_BODY,
        messageTextLockedAt: order?.wa.approvedAt ?? iso(sendStart - D),
        rules: { ...DEFAULT_RULES },
        clientSelfSend: false,
        clientPace: { ...EMPTY_PACE },
        salutationByCategory: {},
        textHistory: [],
        scheduledAt: null,
        status: "done",
        createdBy: "Admin Digivit (DEMO)",
        createdAt: iso(sendStart - H),
      });
      db.sendSessions.push({
        id: sessionId,
        eventId: ev.id,
        broadcastId,
        operator: "Admin Digivit (DEMO)",
        deviceLabel: "Laptop Digivit 1",
        status: "ended",
        scheduledAt: iso(sendStart),
        startedAt: iso(sendStart),
        endedAt: iso(sendStart + 3 * H),
        sentCount: 0,
        failedCount: 0,
        pace: { ...EMPTY_PACE },
        pausedReason: null,
        logoutChecklist: { loggedOut: true, clientConfirmed: true, profileCleaned: true, at: iso(sendStart + 3 * H) },
      });
    }

    if (isPastOrToday) {
      db.ushers.push({
        id: id("ush"),
        eventId: ev.id,
        label: "Pintu Utama — Usher Demo",
        token: generateAccessToken(),
        pinHash: hashPin("000000"),
        validFrom: endOfLocalDay(ev.startsAt, "Asia/Jakarta", -2),
        validUntil: endOfLocalDay(ev.startsAt, "Asia/Jakarta", 1),
        revokedAt: null,
        createdAt: iso(startMs - 3 * D),
      });
    }

    for (let i = 0; i < count; i++) {
      const created = Date.parse(ev.createdAt) + i * 1000;
      const hasPhone = rand() > 0.06;
      const guest: Guest = {
        id: id("gst"),
        eventId: ev.id,
        categoryId: (i < 8 ? cats[0] : pick(cats.slice(1))).id,
        code: generateGuestCode(),
        name: guestName(),
        institution: ev.type === "formal" ? pick(INST) : null,
        phone: hasPhone ? fakePhone() : null,
        email: !hasPhone && rand() > 0.5 ? `tamu${i}@contoh.id` : null,
        maxCompanions: ev.settings.defaultCompanions,
        source: "invited",
        consentAt: null,
        photoId: null,
        notes: null,
        createdAt: iso(created),
        updatedAt: iso(created),
      };
      db.guests.push(guest);

      if (sent) {
        const r = rand();
        db.rsvps.push({
          guestId: guest.id,
          status: r < 0.62 ? "attending" : r < 0.75 ? "not_attending" : "pending",
          companions: r < 0.62 ? Math.min(guest.maxCompanions, Math.round(rand())) : 0,
          respondedAt: r < 0.75 ? iso(startMs - (2 + Math.floor(rand() * 6)) * D) : null,
          message: r < 0.62 && rand() < 0.25 ? DEMO_RSVP_MESSAGES[Math.floor(rand() * DEMO_RSVP_MESSAGES.length)] : null,
        });
        let st: DeliveryStatus = "sent";
        if (!guest.phone) st = "needs_fix";
        else if (rand() < 0.04) st = "failed";
        const at = iso(sendStart + i * 25_000);
        const ses = db.sendSessions.find((x) => x.id === sessionId)!;
        if (st === "sent") ses.sentCount++;
        if (st === "failed") ses.failedCount++;
        db.recipients.push({
          id: id("rcp"),
          broadcastId: broadcastId!,
          guestId: guest.id,
          mergedGuestIds: [],
          status: st,
          providerMessageId: null,
          error: null,
          sentAt: st === "needs_fix" ? null : at,
          failReason: st === "failed" ? "not_on_whatsapp" : null,
          sender: st === "needs_fix" ? null : "team",
          assignedTo: "team",
          sentBy: st === "needs_fix" ? null : "Admin Digivit (DEMO)",
          sessionId: st === "needs_fix" ? null : sessionId,
          batchNo: st === "needs_fix" ? null : Math.floor(i / 40) + 1,
          attempt: 1,
          kind: "invitation",
          phoneUsed: guest.phone,
          salutation: null,
          lockedBy: null,
          lockedUntil: null,
          claimedAt: st === "needs_fix" ? null : at,
          correctionRequestedAt: null,
          updatedAt: at,
        });
      } else {
        db.rsvps.push({ guestId: guest.id, status: "pending", companions: 0, respondedAt: null, message: null });
      }

      // Check-in untuk acara yang sedang/sudah berlangsung
      if (isPastOrToday) {
        const ratio = s?.status === "ongoing" ? 0.55 : 0.82;
        if (rand() < ratio) {
          const t = s?.status === "ongoing" ? nowMs - Math.floor(rand() * 110) * 60_000 : startMs + Math.floor(rand() * 150) * 60_000;
          const offline = rand() < 0.05;
          db.checkins.push(checkin(ev, guest.id, t, offline ? "qr" : pick(["qr", "qr", "qr", "manual_search"] as const), offline));
        }
      }
    }

    if (isPastOrToday) {
      // walk-in
      const walkins = s?.status === "ongoing" ? 4 : 7;
      for (let w = 0; w < walkins; w++) {
        const t = s?.status === "ongoing" ? nowMs - Math.floor(rand() * 90) * 60_000 : startMs + Math.floor(rand() * 150) * 60_000;
        const g: Guest = {
          id: id("gst"),
          eventId: ev.id,
          categoryId: null,
          code: generateGuestCode(),
          name: guestName(),
          institution: pick(INST),
          phone: rand() > 0.3 ? fakePhone() : null,
          email: null,
          maxCompanions: 0,
          source: "walkin",
          consentAt: iso(t),
          photoId: null,
          notes: null,
          createdAt: iso(t),
          updatedAt: iso(t),
        };
        db.guests.push(g);
        db.checkins.push(checkin(ev, g.id, t, "walkin_form", false));
      }
      // satu scan ganda & satu check-in dibatalkan sebagai contoh
      const valid = db.checkins.filter((c) => c.eventId === ev.id && c.status === "valid" && c.method === "qr");
      if (valid[0]) {
        db.checkins.push({ ...checkin(ev, valid[0].guestId, Date.parse(valid[0].checkedInAt) + 12 * 60_000, "qr", false), status: "duplicate" });
      }
      if (valid[1]) {
        valid[1].status = "cancelled";
        valid[1].cancelledBy = "Admin Digivit (DEMO)";
        valid[1].cancelledAt = iso(Date.parse(valid[1].checkedInAt) + 5 * 60_000);
      }
      db.clientAccess.push({
        id: id("cla"),
        eventId: ev.id,
        token: generateAccessToken(),
        canDownload: true,
        hidePhone: true,
        revokedAt: null,
        createdAt: iso(startMs - 5 * D),
      });
    }
  }

  function checkin(ev: DigivitEvent, guestId: string, t: number, method: Checkin["method"], offline: boolean): Checkin {
    const usher = db.ushers.find((u) => u.eventId === ev.id);
    return {
      id: id("chk"),
      eventId: ev.id,
      guestId,
      usherAccessId: method === "walkin_form" ? null : usher?.id ?? null,
      checkedInAt: iso(t),
      recordedAt: iso(offline ? t + 7 * 60_000 : t + 800),
      method,
      companionsPresent: null,
      deviceId: offline ? "perangkat-demo-2" : "perangkat-demo-1",
      wasOffline: offline,
      status: "valid",
      cancelledBy: null,
      cancelledAt: null,
      clientRef: null,
    };
  }

  function seedInvitation(ev: DigivitEvent, s: OrderSeed) {
    const published = ["awaiting_client_approval", "ready_to_send", "sent", "ongoing", "results_held", "completed"].includes(s.status);
    const wedding = s.type === "wedding";
    const corporate = s.template === "formal-corporate";
    // DEMO: foto abstrak berlabel "FOTO DEMO" seolah diunggah klien di form pemesanan.
    const order = db.orders.find((o) => o.id === ev.orderId);
    const photo = (file: string) => {
      const pid = id("oph");
      db.orderPhotos.push({ id: pid, clientId: order?.clientId ?? "", orderId: order?.id ?? null, draftId: null, mime: "image/webp", dataBase64: demoPhoto(file), createdAt: ev.createdAt });
      return pid;
    };
    const cover = photo(corporate ? "sampul-gedung" : s.template === "floral-rustic" ? "sampul-taman" : "sampul-hangat");
    const gallery = (corporate ? ["galeri-5", "galeri-2", "galeri-1"] : s.template === "floral-rustic" ? ["galeri-3", "galeri-6", "galeri-1", "galeri-2"] : ["galeri-1", "galeri-2", "galeri-4", "galeri-3"]).map(photo);
    const names = s.name.replace(/^Pernikahan /, "").replace(" (DEMO)", "").split(" & ");
    const inv: Invitation = {
      id: id("ivt"),
      eventId: ev.id,
      slug: generateInvitationSlug(s.name),
      templateId: s.template,
      content: {
        title: wedding ? "The Wedding of" : "Undangan",
        hosts: s.name.replace(/^Pernikahan /, "").replace(" (DEMO)", ""),
        greeting: wedding
          ? "Dengan memohon rahmat Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami."
          : "Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara berikut.",
        paletteId: "bawaan",
        sessions: wedding
          ? [
              { id: "s1", name: "Akad", startsAt: ev.startsAt, place: ev.venueName },
              { id: "s2", name: "Resepsi", startsAt: iso(Date.parse(ev.startsAt) + 2 * H), place: ev.venueName },
            ]
          : [
              { id: "s1", name: "Registrasi", startsAt: ev.startsAt, place: ev.venueName },
              { id: "s2", name: "Pembukaan & sambutan", startsAt: iso(Date.parse(ev.startsAt) + 0.5 * H), place: ev.venueName },
              { id: "s3", name: "Acara utama", startsAt: iso(Date.parse(ev.startsAt) + 1.5 * H), place: ev.venueName },
            ],
        extraInfo: wedding ? "Dress code: batik atau formal." : "Mohon hadir 30 menit sebelum acara dimulai.",
        couple: wedding && names.length === 2
          ? [
              { name: `${names[0]} Pratiwi`, detail: "Putri dari Bpk. Sutrisno & Ibu Wahyuni (DEMO)" },
              { name: `${names[1]} Saputra`, detail: "Putra dari Bpk. Hartono & Ibu Ratna (DEMO)" },
            ]
          : [],
        coverPhotoId: cover,
        galleryPhotoIds: gallery,
        logoPhotoId: null,
        musicId: wedding ? "demo-lembut" : null,
        cultureId: s.template === "adat-nusantara" ? "jawa" : null,
      },
      rsvpDeadline: iso(Date.parse(ev.startsAt) - 3 * D),
      status: published ? "published" : "draft",
      publishedAt: published ? iso(Date.parse(ev.createdAt) + 3 * D) : null,
      updatedAt: iso(Date.parse(ev.createdAt) + 3 * D),
    };
    db.invitations.push(inv);
  }
}

/** Token tetap DEMO untuk acara Hari-H agar mudah dicoba (lihat config/demo.ts). */
function applyDemoTokens(db: MockDb) {
  const ev = db.events.find((e) => e.orderId === "order_o9");
  if (!ev) return;
  ev.walkinToken = DEMO_WALKIN_TOKEN;
  const usher = db.ushers.find((u) => u.eventId === ev.id);
  if (usher) usher.token = DEMO_USHER_TOKEN;
  // DEMO: sebagian tamu undangan boleh membawa 1 pendamping agar penghitung pendamping bisa dicoba.
  db.guests
    .filter((g) => g.eventId === ev.id && g.source === "invited")
    .forEach((g, i) => {
      if (i % 3 === 0) g.maxCompanions = 1;
    });
}
