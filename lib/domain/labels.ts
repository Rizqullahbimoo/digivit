import type { CategoryColor, DigivitEvent, EventType } from "./types";
import type { BadgeTone } from "@/lib/status";

export const EVENT_TYPE_LABEL: Record<EventType, string> = { wedding: "Pernikahan", formal: "Acara resmi", other: "Lainnya" };

/** Status siklus acara (PRD F-EVT-02). */
export const EVENT_STATUS: Record<DigivitEvent["status"], { label: string; tone: BadgeTone }> = {
  draft: { label: "Draf", tone: "neutral" },
  active: { label: "Aktif", tone: "success" },
  finished: { label: "Selesai", tone: "navy" },
  archived: { label: "Diarsipkan", tone: "neutral" },
};

export const CATEGORY_TONE: Record<CategoryColor, BadgeTone> = {
  navy: "navy",
  gold: "gold",
  success: "success",
  info: "info",
  warning: "warning",
  neutral: "neutral",
};

export const CHECKIN_METHOD_LABEL = { qr: "Scan QR", manual_search: "Cari manual", walkin_form: "Form walk-in" } as const;
export const TZ_SHORT = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" } as const;
