import { CalendarDays, MapPin } from "lucide-react";
import type { ClientNextAction } from "@/lib/domain/client-portal";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import type { OrderEventDetails } from "@/lib/domain/types";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Tujuan tombol "langkah berikutnya" untuk klien. */
export function nextActionHref(orderId: string, next: ClientNextAction) {
  if (!next || next.kind === "wait") return null;
  const base = `/klien/pesanan/${orderId}`;
  if (next.kind === "review_preview") return `${base}/pratinjau`;
  if (next.kind === "fix_order") return `${base}/ubah`;
  if (next.kind === "choose_wa_text") return `${base}/teks-undangan`;
  return `${base}/bayar`;
}

export function EventWhen({ ev, showDays = false, inverse = false }: { ev: Pick<OrderEventDetails, "startsAt" | "timezone" | "venueName">; showDays?: boolean; inverse?: boolean }) {
  const start = new Date(ev.startsAt);
  const days = daysUntil(ev.startsAt, ev.timezone);
  return (
    <div className={cn("flex flex-col gap-1 text-body-sm", inverse ? "text-white/85" : "text-fg-muted")}>
      <p className="flex items-center gap-2">
        <CalendarDays aria-hidden className="size-4 shrink-0" />
        <span>
          {formatDate(start, ev.timezone)}, {formatTime(start, ev.timezone)}
          {showDays && days >= -1 ? <span className={cn("ml-2 rounded-pill px-2 py-0.5 text-caption font-semibold", inverse ? "bg-gold-200 text-navy-900" : "bg-gray-100 text-fg")}>{hLabel(days)}</span> : null}
        </span>
      </p>
      <p className="flex items-center gap-2">
        <MapPin aria-hidden className="size-4 shrink-0" />
        <span className="[overflow-wrap:anywhere]">{ev.venueName}</span>
      </p>
    </div>
  );
}
