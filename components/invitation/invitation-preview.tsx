import { CalendarClock, MapPin } from "lucide-react";
import type { TemplatePalette } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export type PreviewSession = { id: string; name: string; when: string; place: string };

/**
 * Pratinjau undangan sementara (dipakai editor admin & persetujuan klien). Warna diambil dari
 * DATA palet template (bukan gaya komponen). Tampilan final per template dibangun di Tahap 5.
 * `device`: "mobile" = bingkai ponsel, "desktop" = bingkai jendela lebar.
 */
export function InvitationPreview({
  palette,
  title,
  hosts,
  greeting,
  sessions,
  extraInfo,
  rsvpLabel,
  guestName,
  device = "mobile",
  className,
}: {
  palette: TemplatePalette;
  title: string;
  hosts: string;
  greeting: string;
  sessions: PreviewSession[];
  extraInfo: string;
  rsvpLabel: string | null;
  guestName: string;
  device?: "mobile" | "desktop";
  className?: string;
}) {
  const desktop = device === "desktop";
  return (
    <div
      className={cn(
        "mx-auto w-full overflow-hidden border-navy-900 shadow-floating",
        desktop ? "max-w-[860px] rounded-card-lg border-[6px] border-t-[22px]" : "max-w-[360px] rounded-[28px] border-[6px]",
        className,
      )}
    >
      <div className="max-h-[70vh] overflow-y-auto" style={{ background: palette.background, color: palette.ink }}>
        <div className={cn("flex flex-col items-center gap-3 px-6 text-center", desktop ? "pb-12 pt-16" : "pb-8 pt-10")} style={{ background: palette.primary, color: palette.onPrimary }}>
          <p className="text-caption uppercase tracking-[0.25em] opacity-80">{title || " "}</p>
          <p className={cn("font-display leading-tight [overflow-wrap:anywhere]", desktop ? "text-[2.5rem]" : "text-[1.75rem]")}>{hosts || "Nama Penyelenggara"}</p>
          <span aria-hidden className="h-px w-16" style={{ background: palette.accent }} />
          <p className="text-caption opacity-90">Kepada Yth.</p>
          <p className="text-body-sm font-semibold">{guestName}</p>
        </div>
        <div className={cn("flex flex-col gap-5 px-6 py-6 text-body-sm", desktop && "mx-auto max-w-2xl py-10")}>
          {greeting ? <p className="text-center leading-relaxed">{greeting}</p> : <p className="text-center opacity-60">Teks sambutan belum diisi.</p>}
          <div className={cn("flex flex-col gap-3", desktop && sessions.length > 1 && "grid grid-cols-2")}>
            {sessions.map((s) => (
              <div key={s.id} className="flex flex-col items-center gap-1 rounded-card border px-4 py-3 text-center" style={{ borderColor: palette.accent }}>
                <p className="font-display text-body-lg font-semibold">{s.name || "Sesi"}</p>
                <p className="flex items-center gap-1.5 text-caption">
                  <CalendarClock aria-hidden className="size-3.5" />
                  {s.when}
                </p>
                <p className="flex items-center gap-1.5 text-caption">
                  <MapPin aria-hidden className="size-3.5" />
                  {s.place}
                </p>
              </div>
            ))}
          </div>
          {extraInfo ? <p className="text-center text-caption leading-relaxed">{extraInfo}</p> : null}
          {rsvpLabel ? <p className="text-center text-caption">Mohon konfirmasi kehadiran sebelum {rsvpLabel}.</p> : null}
          <div className={cn("flex flex-col gap-2", desktop && "mx-auto w-full max-w-sm")}>
            <span className="rounded-button py-3 text-center text-body-sm font-semibold" style={{ background: palette.primary, color: palette.onPrimary }}>
              Konfirmasi Kehadiran
            </span>
            <span className="rounded-button border py-3 text-center text-body-sm font-semibold" style={{ borderColor: palette.primary }}>
              Lihat QR Saya
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
