import { AlertTriangle, ArrowRight, CalendarDays, CircleDollarSign, ClipboardCheck, Inbox, Receipt, UserCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage, DemoTag, PageHeader } from "@/components/admin/page-header";
import { Badge, OrderStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Banner } from "@/components/ui/state";
import { getDashboard } from "@/lib/data/repo";
import { listOverdueSessions } from "@/lib/data/send-queue-repo";
import { readAs } from "@/lib/data/unit";
import { requireAdmin } from "@/lib/auth";
import { SESSION_MAX_HOURS } from "@/lib/domain/send-queue";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/status";

export const metadata: Metadata = { title: "Dashboard" };

const ACTOR_LABEL = { admin: "Admin", klien: "Klien", sistem: "Sistem" } as const;

export default async function DashboardPage() {
  const d = await getDashboard();
  const overdueSessions = await readAs(await requireAdmin(), () => listOverdueSessions());
  const t = d.totals;
  const attentionCount = d.attention.newOrders.length + d.attention.paymentsToVerify.length + d.attention.unpaidNearEvent.length + d.attention.dpToReview.length;

  return (
    <AdminPage>
      <PageHeader
        title="Dashboard"
        eyebrow={<DemoTag />}
        description="Ringkasan operasional seluruh pesanan dan acara. Angka di halaman ini berasal dari data DEMO, bukan data produksi."
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/admin/pesanan">Lihat Pesanan</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/acara/baru">Buat Acara</Link>
            </Button>
          </>
        }
      />

      {overdueSessions.length ? (
        <Banner tone="danger" icon={<AlertTriangle />} title={`Sesi kirim WhatsApp terbuka lebih dari ${SESSION_MAX_HOURS} jam atau melewati tengah malam`}>
          <ul className="mt-1 flex flex-col gap-1">
            {overdueSessions.map((s) => (
              <li key={s.id}>
                <Link className="font-semibold underline" href={`/admin/acara/${s.eventId}/antrian`}>
                  {s.eventName}
                </Link>{" "}
                · {s.deviceLabel}. Akhiri sesi dan pastikan WhatsApp klien sudah logout.
              </li>
            ))}
          </ul>
        </Banner>
      ) : null}

      <section aria-labelledby="ringkasan" className="flex flex-col gap-3">
        <h2 id="ringkasan" className="sr-only">
          Ringkasan angka
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard label="Total Pesanan" value={t.orders} supporting={`${t.activeOrders} masih berjalan`} icon={<Receipt />} />
          <StatCard
            label="Pesanan Menunggu Verifikasi"
            value={t.awaitingVerification}
            supporting={t.awaitingVerification ? "Perlu diperiksa admin" : "Tidak ada antrean"}
            icon={<ClipboardCheck />}
            action={
              t.awaitingVerification ? (
                <Button asChild variant="tertiary" size="sm" className="-ml-3">
                  <Link href="/admin/pesanan?status=awaiting_verification">
                    Periksa sekarang <ArrowRight />
                  </Link>
                </Button>
              ) : null
            }
          />
          <StatCard label="Acara Aktif" value={t.activeEvents} supporting="Berstatus aktif" icon={<CalendarDays />} />
          <StatCard label="Total Tamu" value={t.guests.toLocaleString("id-ID")} supporting="Seluruh acara, termasuk walk-in" icon={<Users />} />
          <StatCard label="Kehadiran Hari Ini" value={t.checkinsToday} supporting="Check-in sah (WIB)" icon={<UserCheck />} />
          <StatCard
            label="Pembayaran Belum Lunas"
            value={t.unpaid}
            supporting={t.paymentsToVerify ? `${t.paymentsToVerify} bukti QRIS menunggu verifikasi` : "Pesanan aktif belum lunas"}
            icon={<CircleDollarSign />}
            action={
              <Button asChild variant="tertiary" size="sm" className="-ml-3">
                <Link href="/admin/pembayaran">
                  Buka Pembayaran <ArrowRight />
                </Link>
              </Button>
            }
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Perlu Tindakan</CardTitle>
            <CardDescription>Pesanan baru, bukti bayar yang menunggu verifikasi, DP yang perlu ditinjau, dan pesanan belum lunas ≤ 3 hari sebelum acara.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {attentionCount === 0 ? (
              <EmptyState compact icon={<Inbox />} title="Semua beres" description="Tidak ada pesanan atau pembayaran yang menunggu tindakan." />
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {d.attention.paymentsToVerify.map((p) => (
                  <AttentionRow
                    key={p.id}
                    href="/admin/pembayaran?status=awaiting_verification"
                    badge={<Badge tone="info">Verifikasi bayar</Badge>}
                    title={`Bukti ${p.type === "dp" ? "DP" : "pelunasan"} ${p.order.orderNumber}`}
                    detail={`${p.order.eventDetails.name} · ${formatRupiah(p.amount)}`}
                  />
                ))}
                {d.attention.dpToReview.map((o) => (
                  <AttentionRow
                    key={`dp-${o.id}`}
                    href={`/admin/pesanan/${o.id}`}
                    badge={<Badge tone="warning">DP perlu ditinjau</Badge>}
                    title={`${o.orderNumber} · ${o.eventDetails.name}`}
                    detail={`${ORDER_STATUS[o.status].label} · DP ${formatRupiah(o.dpAmount)}`}
                  />
                ))}
                {d.attention.newOrders.map((o) => (
                  <AttentionRow
                    key={o.id}
                    href={`/admin/pesanan/${o.id}`}
                    badge={<Badge tone="gold" dot>Baru</Badge>}
                    title={`${o.orderNumber} · ${o.eventDetails.name}`}
                    detail={ORDER_STATUS[o.status].label}
                  />
                ))}
                {d.attention.unpaidNearEvent.map((o) => (
                  <AttentionRow
                    key={o.id}
                    href={`/admin/pesanan/${o.id}`}
                    badge={
                      <Badge tone="warning">
                        <AlertTriangle aria-hidden className="size-3.5" />
                        Belum lunas
                      </Badge>
                    }
                    title={`${o.orderNumber} · ${o.eventDetails.name}`}
                    detail={`${hLabel(daysUntil(o.eventDetails.startsAt, o.eventDetails.timezone))} · sisa ${formatRupiah(o.totalAmount - o.dpAmount)}`}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Acara Terdekat</CardTitle>
            <CardDescription>Lima acara berikutnya.</CardDescription>
          </CardHeader>
          <CardContent>
            {d.upcoming.length === 0 ? (
              <EmptyState compact icon={<CalendarDays />} title="Belum ada acara mendatang" description="Acara dibuat otomatis saat pesanan disetujui, atau buat manual." />
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {d.upcoming.map((e) => {
                  const days = daysUntil(e.startsAt, e.timezone);
                  return (
                    <li key={e.id}>
                      <Link href={`/admin/acara/${e.id}`} className="focus-ring -mx-2 flex min-h-11 items-center gap-3 rounded-button px-2 py-3 hover:bg-gray-50">
                        <span className="flex w-14 shrink-0 flex-col items-center rounded-input bg-navy-900 py-1.5 text-white">
                          <span className="text-caption font-semibold">{hLabel(days)}</span>
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-body-sm font-semibold text-fg">{e.name}</span>
                          <span className="text-caption text-fg-muted">
                            {formatDate(new Date(e.startsAt), e.timezone)} · {formatTime(new Date(e.startsAt), e.timezone)}
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-caption text-fg-muted">
                          <span className="block text-body-sm font-semibold tabular-nums text-fg">{e.stats.invited}</span>
                          tamu
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Aktivitas Terbaru</CardTitle>
          <CardDescription>Perubahan status pesanan terakhir.</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col divide-y divide-border">
            {d.activity.map((a) => (
              <li key={a.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                <time dateTime={a.at} className="w-40 shrink-0 text-caption tabular-nums text-fg-muted">
                  {formatDate(new Date(a.at))} · {formatTime(new Date(a.at))}
                </time>
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-body-sm">
                  <Link href={`/admin/pesanan/${a.orderId}`} className="focus-ring tap-target rounded font-semibold text-navy-900 underline-offset-4 hover:underline">
                    {a.orderNumber}
                  </Link>
                  <span className="text-fg-muted">menjadi</span>
                  <OrderStatusBadge status={a.toStatus} />
                </span>
                <span className="text-caption text-fg-muted">oleh {ACTOR_LABEL[a.actor]}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Banner tone="info" title="Grafik belum ditampilkan">
        Grafik pesanan dan grafik check-in di prompt desain termasuk lingkup tahap 3 menurut PRD (F-RPT-06). Menunggu keputusan founder.
      </Banner>
    </AdminPage>
  );
}

function AttentionRow({ href, badge, title, detail }: { href: string; badge: React.ReactNode; title: string; detail: string }) {
  return (
    <li>
      <Link href={href} className="focus-ring -mx-2 flex min-h-11 flex-col gap-1 rounded-button px-2 py-3 hover:bg-gray-50 sm:flex-row sm:items-center sm:gap-3">
        <span className="shrink-0">{badge}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-sm font-semibold text-fg">{title}</span>
          <span className="truncate text-caption text-fg-muted">{detail}</span>
        </span>
        <ArrowRight aria-hidden className="hidden size-4 shrink-0 text-fg-muted sm:block" />
      </Link>
    </li>
  );
}
