import { Check, Circle, Clock, Pencil, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { AdminPage, DetailList } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getEventBundle } from "@/lib/data/repo";
import { formatPhone } from "@/lib/domain/phone";
import { CATEGORY_TONE, CHECKIN_METHOD_LABEL, EVENT_TYPE_LABEL } from "@/lib/domain/labels";
import { formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Ringkasan Acara" };

export default async function EventOverviewPage({ params }: PageProps<"/admin/acara/[id]">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const { event: e, stats: s, order } = b;
  const guestById = new Map(b.guests.map((g) => [g.id, g]));
  const catById = new Map(b.categories.map((c) => [c.id, c]));
  const recent = b.checkins
    .filter((c) => c.status === "valid")
    .sort((a, z) => z.checkedInAt.localeCompare(a.checkedInAt))
    .slice(0, 10);
  const companions = b.rsvps.filter((r) => r.status === "attending").reduce((n, r) => n + r.companions, 0);
  const anySent = b.recipients.some((r) => r.status === "sent" || r.status === "delivered" || r.status === "read");

  const steps = [
    { done: b.guests.some((g) => g.source === "invited"), label: "Daftar tamu terisi", href: "tamu" },
    { done: b.invitation?.status === "published", label: "Undangan diterbitkan", href: "undangan" },
    ...(order ? [{ done: Boolean(order.previewApprovedAt), label: "Pratinjau disetujui klien", href: `/admin/pesanan/${order.id}` }] : []),
    { done: order?.wa.status === "approved", label: "Teks undangan WhatsApp disetujui", href: order ? `/admin/pesanan/${order.id}#teks-wa` : "antrian" },
    { done: anySent, label: "Undangan dikirim ke tamu", href: "antrian" },
    { done: b.ushers.some((u) => !u.revokedAt), label: "Akses usher dibuat", href: "akses" },
    { done: b.clientAccess.some((c) => !c.revokedAt), label: "Link pantau klien dibuat", href: "akses" },
  ];

  return (
    <AdminPage>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-h3 text-fg">Ringkasan Kehadiran</h2>
        <AutoRefresh />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Tamu diundang" value={s.invited} supporting={`${b.categories.length} kategori`} />
        <StatCard label="RSVP hadir" value={s.rsvpAttending} supporting={`+${companions} pendamping · ${s.rsvpNotAttending} tidak hadir · ${s.rsvpPending} belum merespons`} />
        <StatCard label="Sudah hadir" value={s.checkedIn} supporting={`${s.attendanceRate}% dari tamu diundang`} icon={<UserCheck />} />
        <StatCard label="Walk-in" value={s.walkin} supporting="Tamu tanpa undangan" />
        <StatCard label="Belum hadir" value={s.notArrived} supporting="Tamu undangan yang belum check-in" />
        <Card className="flex flex-col justify-center gap-3 p-5">
          <p className="text-body-sm font-medium text-fg-muted">Persentase kehadiran</p>
          <p className="text-h3 font-semibold tabular-nums text-fg">{s.attendanceRate}%</p>
          <div
            role="progressbar"
            aria-label="Persentase kehadiran"
            aria-valuenow={s.attendanceRate}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-pill bg-gray-100"
          >
            <div className="h-full rounded-pill bg-gold-500" style={{ width: `${Math.min(100, s.attendanceRate)}%` }} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Kedatangan Terbaru</CardTitle>
            <CardDescription>Sepuluh check-in sah terakhir.</CardDescription>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState compact icon={<Clock />} title="Belum ada tamu yang hadir" description="Kedatangan muncul di sini begitu usher memindai QR tamu." />
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {recent.map((c) => {
                  const g = guestById.get(c.guestId);
                  const cat = g?.categoryId ? catById.get(g.categoryId) : null;
                  return (
                    <li key={c.id} className="flex items-center gap-3 py-3">
                      <time dateTime={c.checkedInAt} className="w-20 shrink-0 text-body-sm font-semibold tabular-nums text-navy-900">
                        {formatTime(new Date(c.checkedInAt), e.timezone)}
                      </time>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-body-sm font-semibold text-fg">{g?.name ?? "Tamu dihapus"}</span>
                        <span className="truncate text-caption text-fg-muted">
                          {g?.institution ?? (g?.source === "walkin" ? "Walk-in" : "—")} · {CHECKIN_METHOD_LABEL[c.method]}
                          {c.wasOffline ? " · tercatat offline" : ""}
                        </span>
                      </span>
                      {cat ? <Badge tone={CATEGORY_TONE[cat.color]}>{cat.name}</Badge> : g?.source === "walkin" ? <Badge tone="info">Walk-in</Badge> : null}
                    </li>
                  );
                })}
              </ul>
            )}
            <Button asChild variant="tertiary" className="-ml-3 mt-2">
              <Link href={`/admin/acara/${e.id}/check-in`}>Lihat semua check-in</Link>
            </Button>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Persiapan Acara</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-1">
                {steps.map((st) => (
                  <li key={st.label}>
                    <Link
                      href={st.href.startsWith("/") ? st.href : `/admin/acara/${e.id}/${st.href}`}
                      className="focus-ring -mx-2 flex min-h-11 items-center gap-3 rounded-button px-2 text-body-sm hover:bg-gray-50"
                    >
                      {st.done ? (
                        <span className="flex size-6 items-center justify-center rounded-full bg-success-bg text-success-fg">
                          <Check aria-hidden className="size-4" />
                        </span>
                      ) : (
                        <Circle aria-hidden className="size-6 text-gray-300" />
                      )}
                      <span className={st.done ? "text-fg" : "text-fg-muted"}>{st.label}</span>
                      <span className="sr-only">{st.done ? "(selesai)" : "(belum)"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <CardTitle>Info Acara</CardTitle>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/admin/acara/${e.id}/edit`}>
                  <Pencil />
                  Edit
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <DetailList
                className="sm:grid-cols-1"
                items={[
                  { label: "Jenis", value: EVENT_TYPE_LABEL[e.type] },
                  { label: "Waktu", value: `${formatDate(new Date(e.startsAt), e.timezone)}, ${formatTime(new Date(e.startsAt), e.timezone)}${e.endsAt ? ` – ${formatTime(new Date(e.endsAt), e.timezone)}` : ""}` },
                  { label: "Lokasi", value: `${e.venueName}${e.venueAddress ? `, ${e.venueAddress}` : ""}` },
                  { label: "Klien", value: `${e.clientName}${e.clientContact ? ` · ${formatPhone(e.clientContact)}` : ""}` },
                  { label: "Pendamping default", value: `${e.settings.defaultCompanions} orang` },
                  { label: "Walk-in mandiri", value: e.settings.selfWalkinEnabled ? `Aktif${e.settings.walkinPhotoRequired ? ", foto wajib" : ", foto opsional"}` : "Nonaktif" },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
