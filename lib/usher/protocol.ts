import type { CategoryColor, EventSettings } from "@/lib/domain/types";
import type { EventTimezone } from "@/lib/format";
import type { ScanOutcome } from "@/lib/domain/checkin";
import type { WalkinDraft } from "@/lib/domain/walkin";

/**
 * Kontrak data perangkat usher ↔ server. Dipakai server (route handler) dan klien
 * (IndexedDB, antrean). Data di perangkat dibuat minimal: TANPA nomor HP/email (PRD 9.4).
 */

export type ManifestGuest = {
  id: string;
  code: string;
  name: string;
  institution: string | null;
  category: { name: string; color: CategoryColor } | null;
  source: "invited" | "walkin";
  maxCompanions: number;
  /** Jumlah pendamping dari RSVP "hadir"; null bila belum/ tidak RSVP hadir. */
  rsvpCompanions: number | null;
  checkin: { at: string; by: string; offline: boolean } | null;
};

export type UsherManifest = {
  version: 1;
  generatedAt: string;
  usher: { label: string; validUntil: string };
  event: {
    id: string;
    name: string;
    startsAt: string;
    timezone: EventTimezone;
    venueName: string;
    settings: EventSettings;
  };
  guests: ManifestGuest[];
};

export type ScanOp = {
  kind: "scan";
  ref: string;
  code: string;
  method: "qr" | "manual_search";
  at: string;
  offline: boolean;
  deviceId: string;
  companions: number | null;
};

export type CompanionsOp = { kind: "companions"; ref: string; checkinRef: string; count: number; deviceId: string };

export type WalkinOp = {
  kind: "walkin";
  ref: string;
  at: string;
  offline: boolean;
  deviceId: string;
  data: WalkinDraft;
};

export type SyncOp = ScanOp | CompanionsOp | WalkinOp;

export type GuestSummary = Pick<ManifestGuest, "id" | "code" | "name" | "institution" | "category" | "maxCompanions" | "rsvpCompanions">;

export type SyncResult =
  | { ref: string; ok: true; kind: "scan"; outcome: ScanOutcome; guest: GuestSummary | null; at: string | null; first: { at: string; by: string } | null }
  | { ref: string; ok: true; kind: "companions" }
  | { ref: string; ok: true; kind: "walkin"; guest: GuestSummary; at: string }
  | { ref: string; ok: false; message: string; fieldErrors?: Record<string, string>; retry: boolean };

export type SyncResponse = { results: SyncResult[]; serverTime: string };

/** Galat sesi/akses dari server: perangkat berhenti sinkron dan meminta PIN ulang / hubungi admin. */
export type UsherApiError = { error: "session" | "access" | "bad_request" | "too_large"; message: string };

export const MAX_OPS_PER_SYNC = 50;
export const MAX_SYNC_BODY_BYTES = 8 * 1024 * 1024;
