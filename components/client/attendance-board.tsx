import { Download, Lock, UserCheck } from "lucide-react";
import type { ReactNode } from "react";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { AttendanceView } from "@/lib/data/client-repo";
import { CATEGORY_TONE } from "@/lib/domain/labels";
import { formatDate, formatTime } from "@/lib/format";

/**
 * Pantau kehadiran read-only (desain 7.8, PRD US-K01). Dipakai portal klien dan link /c/[token].
 * Bila hasil ditahan: halaman terkunci + CTA pelunasan, tanpa data tamu sama sekali.
 */
export function AttendanceBoard({ view, exportBase, unlockAction }: { view: AttendanceView; exportBase: string | null; unlockAction: ReactNode }) {
  const tz = view.timezone;
  const start = new Date(view.startsAt);
  const live = view.live;

  if (view.locked) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <EmptyState
          icon={<Lock />}
          title="Data kehadiran Anda sudah siap."
          description={
            <>
              Silakan selesaikan pelunasan untuk membuka daftar hadir dan laporan acara.
              <span className="mt-2 block">Layanan hari-H (scan QR, walk-in, dan check-in tamu) tetap berjalan seperti biasa.</span>
            </>
          }
          action={unlockAction}
        />
      </Card>
    );
  }
  const s = view.stats!;
  return (
    <div className="flex flex-col gap-6">
      {live ? <AutoRefresh intervalMs={10_000} /> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-body-sm text-fg-muted">
          {formatDate(start, tz)}, {formatTime(start, tz)} · {view.venueName}
          {live ? <Badge tone="success" className="ml-2">Diperbarui otomatis</Badge> : null}
        </p>
        {exportBase ? (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" size="sm">
              <a href={`${exportBase}?format=xlsx`}>
                <Download aria-hidden />
                Excel
              </a>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <a href={`${exportBase}?format=pdf`}>
                <Download aria-hidden />
                PDF
              </a>
            </Button>
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total undangan" value={s.invited} />
        <StatCard label="RSVP hadir" value={s.rsvpAttending} supporting={`${s.rsvpNotAttending} tidak hadir`} />
        <StatCard label="Total hadir" value={s.checkedIn} supporting={`${s.attendanceRate}% dari undangan`} />
        <StatCard label="Walk-in" value={s.walkin} />
        <StatCard label="Belum hadir" value={s.notArrived} className="col-span-2 lg:col-span-1" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Kedatangan terbaru</CardTitle>
        </CardHeader>
        <CardContent>
          {view.arrivals.length ? (
            <ol className="divide-y divide-border">
              {view.arrivals.slice(0, 50).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-fg [overflow-wrap:anywhere]">{a.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {a.institution ? <span className="text-caption text-fg-muted">{a.institution}</span> : null}
                      {a.category ? <Badge tone={CATEGORY_TONE[a.category.color]}>{a.category.name}</Badge> : null}
                      {a.walkin ? <Badge tone="info">Walk-in</Badge> : null}
                      {a.companions ? <span className="text-caption text-fg-muted">+{a.companions} pendamping</span> : null}
                    </div>
                  </div>
                  <span className="shrink-0 text-body-sm font-semibold tabular-nums text-fg">{formatTime(new Date(a.at), tz)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState compact icon={<UserCheck />} title="Belum ada tamu yang hadir" description="Tamu yang check-in akan muncul di sini secara langsung pada hari-H." />
          )}
          {view.arrivals.length > 50 ? <p className="pt-3 text-caption text-fg-muted">Menampilkan 50 kedatangan terbaru dari {view.arrivals.length}.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
