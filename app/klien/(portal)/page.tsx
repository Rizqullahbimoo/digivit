import { ArrowRight, CalendarHeart, FileClock, Mail, Plus, Receipt, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { nextActionHref, EventWhen } from "@/components/client/order-bits";
import { ClientPage } from "@/components/client/page";
import { ProgressTimeline } from "@/components/client/progress-timeline";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Card, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClientHome, type ClientOrderCard } from "@/lib/data/client-repo";
import { ORDER_STEPS } from "@/lib/domain/order-form";
import { formatDate, formatRupiah } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/status";

export const metadata: Metadata = { title: "Beranda" };

export default async function ClientDashboardPage() {
  const me = await requireClient("/klien");
  const home = await getClientHome(me.id);
  const [hero, ...others] = home.active;
  const firstName = home.client.name.split(/\s+/)[0];

  return (
    <ClientPage>
      <div className="flex flex-col gap-1">
        <h1 className="text-h2 text-fg">Selamat datang, {firstName}.</h1>
        <p className="text-body-sm text-fg-muted">{hero ? "Berikut perkembangan acara terdekat Anda." : "Mulai siapkan undangan digital dan buku tamu acara Anda."}</p>
      </div>

      {home.drafts.length ? (
        <Banner tone="info" icon={<FileClock />} title={`Anda punya ${home.drafts.length} draf pesanan`}>
          <ul className="mt-1 flex flex-col gap-1">
            {home.drafts.map((d) => (
              <li key={d.id}>
                <Link href={`/klien/pesanan/baru?draf=${d.id}`} className="focus-ring inline-flex min-h-11 items-center gap-1 rounded font-semibold underline underline-offset-2">
                  Lanjutkan “{d.name}” — langkah {d.step + 1}: {ORDER_STEPS[d.step]?.label}
                </Link>
              </li>
            ))}
          </ul>
        </Banner>
      ) : null}

      {hero ? <HeroCard order={hero} /> : (
        <Card>
          <EmptyState
            icon={<CalendarHeart />}
            title="Belum ada pesanan aktif"
            description="Pilih paket dan template, isi detail acara, lalu bayar DP. Tim Digivit menyiapkan undangan Anda."
            action={
              <Button asChild size="lg">
                <Link href="/klien/pesanan/baru">
                  <Plus aria-hidden />
                  Pesan Undangan
                </Link>
              </Button>
            }
            secondaryAction={
              <Button asChild variant="secondary">
                <Link href="/paket">Lihat Paket</Link>
              </Button>
            }
          />
        </Card>
      )}

      {others.length ? (
        <section aria-labelledby="pesanan-lain" className="flex flex-col gap-3">
          <h2 id="pesanan-lain" className="text-h4 text-fg">Pesanan aktif lainnya</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {others.map((o) => (
              <li key={o.id}>
                <Link href={`/klien/pesanan/${o.id}`} className="focus-ring flex h-full flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-floating">
                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={o.status} />
                    <PaymentStatusBadge status={o.paymentStatus} />
                  </div>
                  <p className="text-h4 text-fg [overflow-wrap:anywhere]">{o.eventDetails.name}</p>
                  <EventWhen ev={o.eventDetails} showDays />
                  {o.next ? <p className="mt-auto text-body-sm font-semibold text-navy-900">{o.next.label} <ArrowRight aria-hidden className="inline size-4" /></p> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {home.past.length ? (
        <p className="text-body-sm text-fg-muted">
          {home.past.length} pesanan selesai atau berhenti.{" "}
          <Link href="/klien/pesanan" className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-2">
            Lihat semua pesanan
          </Link>
        </p>
      ) : null}
    </ClientPage>
  );
}

function HeroCard({ order: o }: { order: ClientOrderCard }) {
  const href = nextActionHref(o.id, o.next);
  const pay = PAYMENT_STATUS[o.paymentStatus];
  return (
    <>
      <section aria-labelledby="acara-utama" className="overflow-hidden rounded-card-lg border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-5 bg-navy-900 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-pill bg-white/10 px-3 py-1 text-caption font-semibold text-gold-200">{o.orderNumber}</span>
            <span className="rounded-pill bg-white px-3 py-1 text-caption font-semibold text-navy-900">{ORDER_STATUS[o.status].label}</span>
          </div>
          <div className="flex flex-col gap-2">
            <h2 id="acara-utama" className="font-display text-[1.75rem] leading-tight text-white sm:text-[2.25rem] [overflow-wrap:anywhere]">
              {o.eventDetails.name}
            </h2>
            <EventWhen ev={o.eventDetails} showDays inverse />
          </div>
          {o.next ? (
            <div className="flex flex-col gap-3 rounded-card bg-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-body-sm text-white/90">{o.next.kind === "wait" ? o.next.label : "Langkah Anda berikutnya:"}</p>
              {href ? (
                <Button asChild variant="accent" className="sm:shrink-0">
                  <Link href={href}>
                    {o.next.label}
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-col gap-4 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-body font-semibold text-fg">Progres persiapan</h3>
            <Link href={`/klien/pesanan/${o.id}`} className="focus-ring inline-flex min-h-11 items-center gap-1 rounded px-1 text-body-sm font-semibold text-navy-900 underline underline-offset-2">
              Detail pesanan
            </Link>
          </div>
          <ProgressTimeline progress={o.progress} />
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Status pembayaran"
          icon={<Receipt />}
          value={pay.label}
          supporting={o.openBill ? `Tagihan ${o.openBill.type === "dp" ? "DP" : "pelunasan"} ${formatRupiah(o.openBill.amount)} · jatuh tempo ${formatDate(new Date(o.openBill.dueAt), o.eventDetails.timezone)}` : `Total paket ${formatRupiah(o.totalAmount)}`}
        />
        <StatCard
          label="Undangan terkirim"
          icon={<Mail />}
          value={o.delivery ? `${o.delivery.sent} / ${o.delivery.total}` : "—"}
          supporting={
            o.delivery
              ? o.delivery.failed || o.delivery.needsFix
                ? `${o.delivery.failed + o.delivery.needsFix} perlu ditangani (nomor salah/kosong). ${o.delivery.opened} sudah membuka.`
                : `${o.delivery.opened} sudah membuka (RSVP/check-in).`
              : "Undangan dikirim setelah pratinjau disetujui."
          }
          action={
            o.delivery ? (
              <Button asChild variant="secondary" size="sm">
                <Link href={`/klien/pesanan/${o.id}#status-undangan`}>Lihat status</Link>
              </Button>
            ) : null
          }
        />
        <StatCard
          label="Konfirmasi kehadiran"
          icon={<Users />}
          value={o.stats ? `${o.stats.rsvpAttending} hadir` : "—"}
          supporting={o.stats ? `${o.stats.rsvpNotAttending} tidak hadir · ${o.stats.rsvpPending} belum merespons` : "Tampil setelah undangan dikirim."}
          action={
            o.stats ? (
              <Button asChild variant="secondary" size="sm">
                <Link href={`/klien/pesanan/${o.id}/kehadiran`}>Pantau kehadiran</Link>
              </Button>
            ) : null
          }
        />
      </div>
    </>
  );
}
