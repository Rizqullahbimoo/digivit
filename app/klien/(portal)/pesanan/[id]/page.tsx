import { ArrowRight, Download, Eye, FileText, MessageSquareText, PencilLine, Users, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { DetailList } from "@/components/admin/page-header";
import { CancelOrder } from "@/components/client/cancel-order";
import { EventWhen, nextActionHref } from "@/components/client/order-bits";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { ProgressTimeline } from "@/components/client/progress-timeline";
import { SendStatusCard } from "@/components/client/send/send-status-card";
import { Badge, OrderStatusBadge, PaymentStatusBadge, PaymentTransactionBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClientOrder } from "@/lib/data/client-repo";
import { CLIENT_STATUS_TEXT, previewRevisionsLeft } from "@/lib/domain/client-portal";
import { EVENT_TYPE_LABEL } from "@/lib/domain/labels";
import { computeRemaining } from "@/lib/domain/payments";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/status";

export const metadata: Metadata = { title: "Detail Pesanan" };

const ACTOR = { admin: "Admin Digivit", klien: "Anda", sistem: "Sistem" } as const;
const INVOICE_STATUS = { unpaid: { label: "Belum dibayar", tone: "warning" }, paid: { label: "Lunas", tone: "success" }, void: { label: "Batal (void)", tone: "neutral" } } as const;

export default async function ClientOrderPage({ params }: PageProps<"/klien/pesanan/[id]">) {
  const { id } = await params;
  const me = await requireClient(`/klien/pesanan/${id}`);
  const d = await getClientOrder(me.id, id);
  if (!d) notFound();
  const { order, card, logs, payments, invoices } = d;
  const ev = order.eventDetails;
  const tz = ev.timezone;
  const when = (iso: string) => `${formatDate(new Date(iso), tz)}, ${formatTime(new Date(iso), tz)}`;
  const href = nextActionHref(order.id, card.next);
  const adminMessages = logs.filter((l) => l.actor === "admin" && l.note).reverse();
  const remaining = computeRemaining(order);
  const hasPreview = ["awaiting_client_approval", "ready_to_send", "sent", "ongoing", "results_held", "completed"].includes(order.status);

  return (
    <ClientPage>
      {["awaiting_verification", "processing"].includes(order.status) ? <AutoRefresh intervalMs={15_000} /> : null}
      <ClientHeader
        back={{ href: "/klien/pesanan", label: "Pesanan Saya" }}
        eyebrow={
          <>
            <span className="text-caption font-semibold text-fg-muted">{order.orderNumber}</span>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            {order.resultsLocked ? <Badge tone="warning">Laporan terkunci</Badge> : null}
          </>
        }
        title={ev.name}
        description={CLIENT_STATUS_TEXT[order.status]}
        actions={
          href && card.next ? (
            <Button asChild size="lg">
              <Link href={href}>
                {card.next.label}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : null
        }
      />

      {order.status === "needs_revision" && adminMessages[0] ? (
        <Banner tone="warning" title="Admin meminta perbaikan data">
          {adminMessages[0].note}
        </Banner>
      ) : null}
      {card.next?.kind === "wait" ? <Banner tone="info">{card.next.label}</Banner> : null}
      {order.status === "expired" ? <Banner tone="warning" title="Pesanan kedaluwarsa">DP tidak dibayar dalam 2 × 24 jam. Silakan buat pesanan baru bila masih ingin memakai Digivit.</Banner> : null}

      <Card>
        <CardHeader>
          <CardTitle>Progres persiapan</CardTitle>
        </CardHeader>
        <CardContent>
          <ProgressTimeline progress={card.progress} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Detail acara</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <EventWhen ev={ev} showDays />
              <DetailList
                items={[
                  { label: "Jenis acara", value: EVENT_TYPE_LABEL[ev.type] },
                  { label: "Alamat", value: ev.venueAddress || "—" },
                  { label: "Template", value: d.template ? d.template.name : "—" },
                  { label: "Jumlah tamu", value: `${order.draftGuests.length || "—"} (kuota ${order.packageSnapshot.maxInvites})` },
                  ...(ev.sessions?.length ? [{ label: "Sesi tambahan", value: ev.sessions.map((s) => `${s.name} — ${when(s.startsAt)}`).join("; ") }] : []),
                  ...(ev.notes ? [{ label: "Catatan untuk admin", value: ev.notes }] : []),
                ]}
              />
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                <Button asChild variant="secondary">
                  <Link href={`/klien/pesanan/${order.id}/tamu`}>
                    <Users aria-hidden />
                    Daftar Tamu
                  </Link>
                </Button>
                {hasPreview ? (
                  <Button asChild variant="secondary">
                    <Link href={`/klien/pesanan/${order.id}/pratinjau`}>
                      <Eye aria-hidden />
                      Pratinjau Undangan
                    </Link>
                  </Button>
                ) : null}
                {d.event ? (
                  <Button asChild variant="secondary">
                    <Link href={`/klien/pesanan/${order.id}/kehadiran`}>
                      <UsersRound aria-hidden />
                      Pantau Kehadiran
                    </Link>
                  </Button>
                ) : null}
                {order.status === "needs_revision" ? (
                  <Button asChild variant="secondary">
                    <Link href={`/klien/pesanan/${order.id}/ubah`}>
                      <PencilLine aria-hidden />
                      Perbaiki Data
                    </Link>
                  </Button>
                ) : null}
              </div>
              {hasPreview && order.previewApprovedAt ? (
                <p className="text-caption text-fg-muted">Pratinjau disetujui {when(order.previewApprovedAt)}.</p>
              ) : order.status === "awaiting_client_approval" ? (
                <p className="text-caption text-fg-muted">Sisa kesempatan revisi pratinjau: {previewRevisionsLeft(order)} dari 3.</p>
              ) : null}
            </CardContent>
          </Card>

          {d.sendStatus ? <SendStatusCard orderId={order.id} status={d.sendStatus} textEditable={d.waTextEditable} /> : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareText aria-hidden className="size-5" />
                Pesan dari admin
              </CardTitle>
            </CardHeader>
            <CardContent>
              {adminMessages.length ? (
                <ul className="flex flex-col gap-3">
                  {adminMessages.map((m) => (
                    <li key={m.id} className="rounded-card border border-border bg-gray-50 p-4">
                      <p className="text-body-sm text-fg">{m.note}</p>
                      <p className="mt-1 text-caption text-fg-muted">{when(m.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-sm text-fg-muted">Belum ada pesan. Bila ada yang perlu diperbaiki, admin akan menuliskannya di sini.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Riwayat perubahan</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-4 border-l-2 border-gray-200 pl-5">
                {[...logs].reverse().map((l) => (
                  <li key={l.id} className="relative">
                    <span aria-hidden className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-surface bg-navy-700" />
                    <p className="text-body-sm font-semibold text-fg">{ORDER_STATUS[l.toStatus].label}</p>
                    <p className="text-caption text-fg-muted">
                      {when(l.createdAt)} · {ACTOR[l.actor]}
                    </p>
                    {l.note && l.actor !== "admin" ? <p className="mt-1 text-body-sm text-fg-muted">{l.note}</p> : null}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Paket & pembayaran</CardTitle>
              <CardDescription>{order.packageSnapshot.name}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 text-body-sm">
                <Row label="Total paket" value={formatRupiah(order.totalAmount)} />
                <Row label="DP 50%" value={formatRupiah(order.dpAmount)} />
                <Row label="Sisa pembayaran" value={formatRupiah(remaining)} strong />
              </dl>
              <ul className="flex flex-col gap-2 border-t border-border pt-4">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-body-sm font-semibold text-fg">{p.type === "dp" ? "DP" : "Pelunasan"} · {formatRupiah(p.amount)}</p>
                      <p className="text-caption text-fg-muted">Jatuh tempo {when(p.dueAt)}</p>
                      {p.rejectionReason && p.status === "rejected" ? <p className="text-caption text-danger-fg">Ditolak: {p.rejectionReason}</p> : null}
                    </div>
                    <PaymentTransactionBadge status={p.status} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoice</CardTitle>
            </CardHeader>
            <CardContent>
              {invoices.length ? (
                <ul className="flex flex-col gap-2">
                  {invoices.map((inv) => (
                    <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border p-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-body-sm font-semibold text-fg">
                          <FileText aria-hidden className="size-4 shrink-0" />
                          <span className="truncate">{inv.invoiceNumber}</span>
                        </p>
                        <p className="text-caption text-fg-muted">
                          {inv.type === "dp" ? "DP" : "Pelunasan"} · {formatRupiah(inv.amount)}
                        </p>
                        <Badge tone={INVOICE_STATUS[inv.status].tone} className="mt-1">{INVOICE_STATUS[inv.status].label}</Badge>
                      </div>
                      <Button asChild variant="secondary" size="sm">
                        <a href={`/klien/invoice/${inv.id}`} target="_blank" rel="noopener">
                          <Download aria-hidden />
                          PDF
                        </a>
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-sm text-fg-muted">Belum ada invoice.</p>
              )}
            </CardContent>
          </Card>

          {order.status === "processing" ? (
            <Card>
              <CardHeader>
                <CardTitle>Batalkan pesanan</CardTitle>
                <CardDescription>Pembatalan oleh klien membuat DP hangus sesuai syarat layanan.</CardDescription>
              </CardHeader>
              <CardContent>
                <CancelOrder orderId={order.id} dpAmount={order.dpAmount} />
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </ClientPage>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-fg-muted">{label}</dt>
      <dd className={strong ? "font-semibold tabular-nums text-fg" : "tabular-nums text-fg"}>{value}</dd>
    </div>
  );
}
