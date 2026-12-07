import { AlertTriangle, CircleCheck, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DpReview } from "@/components/admin/dp-review";
import { OrderActions, OrderNotes } from "@/components/admin/order-actions";
import { AdminPage, DemoTag, DetailList, PageHeader } from "@/components/admin/page-header";
import { Badge, OrderStatusBadge, PaymentStatusBadge, PaymentTransactionBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { getOrderDetail } from "@/lib/data/repo";
import { WaClauseRecordCard } from "@/components/admin/wa-clause-record";
import { WaTextReview } from "@/components/admin/wa-text-review";
import { waTextInfo } from "@/lib/data/send-queue-repo";
import { readAs } from "@/lib/data/unit";
import { requireAdmin } from "@/lib/auth";
import { APP_HOST } from "@/lib/links";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import { localDay, waClauseState } from "@/lib/domain/send-queue";
import { validateGuestRows } from "@/lib/domain/guests";
import { availableAdminActions } from "@/lib/domain/orders";
import { computeRemaining, isUnpaidNearEvent } from "@/lib/domain/payments";
import { formatPhone } from "@/lib/domain/phone";
import { getTemplate } from "@/lib/domain/templates";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { DP_RESOLUTION, ORDER_STATUS } from "@/lib/status";

export const metadata: Metadata = { title: "Detail Pesanan" };

const EVENT_TYPE = { wedding: "Pernikahan", formal: "Acara resmi", other: "Lainnya" } as const;
const ACTOR = { admin: "Admin", klien: "Klien", sistem: "Sistem" } as const;
const METHOD = { gateway: "Midtrans", qris_static: "QRIS statis" } as const;

export default async function OrderDetailPage({ params }: PageProps<"/admin/pesanan/[id]">) {
  const { id } = await params;
  const detail = await getOrderDetail(id);
  if (!detail) notFound();
  const { order, client, logs, payments, invoices, event, audit, photos } = detail;
  const waInfo = await readAs(await requireAdmin(), () => waTextInfo(order.id));
  const ev = order.eventDetails;
  const start = new Date(ev.startsAt);
  const guestCheck = validateGuestRows(order.draftGuests.map((g) => ({ name: g.name, phone: g.phone, institution: g.institution, category: g.category })));
  const guestErrors = guestCheck.filter((r) => r.errors.length > 0);
  const template = order.requestedTemplateId ? getTemplate(order.requestedTemplateId) : null;
  const actions = availableAdminActions(order);
  const nearUnpaid = isUnpaidNearEvent(order);

  return (
    <AdminPage>
      <PageHeader
        back={{ href: "/admin/pesanan", label: "Semua pesanan" }}
        eyebrow={
          <>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            {order.resultsLocked ? <Badge tone="warning">Hasil ditahan</Badge> : null}
            {order.dpResolution ? <Badge tone={DP_RESOLUTION[order.dpResolution].tone}>{DP_RESOLUTION[order.dpResolution].label}</Badge> : null}
            {order.createdBy === "admin" ? <Badge tone="neutral">Dibuat admin</Badge> : null}
            <DemoTag />
          </>
        }
        title={order.orderNumber}
        description={`${ev.name} · dibuat ${formatDate(new Date(order.createdAt))}`}
      />

      {order.dpResolution === "needs_review" ? (
        <Banner tone="warning" icon={<AlertTriangle />} title="DP perlu ditinjau">
          Pesanan {order.status === "rejected" ? "ditolak" : "dibatalkan"} oleh pihak Digivit setelah DP {formatRupiah(order.dpAmount)} masuk. Bila bukan kesalahan klien, DP
          dikembalikan penuh. Tentukan di bagian Pembayaran & Invoice.
        </Banner>
      ) : null}

      {nearUnpaid ? (
        <Banner tone="warning" icon={<AlertTriangle />} title={`Belum lunas, acara ${hLabel(daysUntil(ev.startsAt, ev.timezone))}`}>
          Sisa tagihan {formatRupiah(computeRemaining(order))}. Jatuh tempo pelunasan H-1, batas akhir H+1.
        </Banner>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Acara</CardTitle>
            </CardHeader>
            <CardContent>
              <DetailList
                items={[
                  { label: "Nama acara", value: ev.name },
                  { label: "Jenis", value: EVENT_TYPE[ev.type] },
                  { label: "Tanggal", value: formatDate(start, ev.timezone) },
                  { label: "Jam mulai", value: formatTime(start, ev.timezone) },
                  { label: "Lokasi", value: ev.venueName },
                  { label: "Alamat", value: ev.venueAddress || "—" },
                  {
                    label: "Link peta",
                    value: ev.mapUrl ? (
                      <a href={ev.mapUrl} target="_blank" rel="noreferrer" className="focus-ring rounded font-medium text-navy-900 underline underline-offset-4">
                        Buka peta
                      </a>
                    ) : (
                      "—"
                    ),
                  },
                  { label: "Catatan klien", value: ev.notes || "—" },
                ]}
              />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Data Klien</CardTitle>
              </CardHeader>
              <CardContent>
                <DetailList
                  className="sm:grid-cols-1"
                  items={[
                    { label: "Nama", value: client.name },
                    { label: "Instansi", value: client.institution ?? "—" },
                    { label: "WhatsApp", value: formatPhone(client.phone) },
                    { label: "Email", value: client.email },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Paket & Template</CardTitle>
                <CardDescription>Snapshot saat dipesan; perubahan paket tidak memengaruhi pesanan ini.</CardDescription>
              </CardHeader>
              <CardContent>
                <DetailList
                  className="sm:grid-cols-1"
                  items={[
                    { label: "Paket", value: <span className="flex items-center gap-2">{order.packageSnapshot.name} <DemoTag /></span> },
                    { label: "Kuota undangan", value: `${order.packageSnapshot.maxInvites.toLocaleString("id-ID")} tamu` },
                    { label: "Template pilihan", value: template ? template.name : "Belum dipilih" },
                    {
                      label: "Persetujuan syarat pembatalan",
                      value: order.cancellationTermsAcceptedAt ? `Disetujui ${formatDate(new Date(order.cancellationTermsAcceptedAt))}` : "Belum",
                    },
                    {
                      label: "Revisi pratinjau oleh klien",
                      value: `${order.previewRevisionCount} dari 3${order.previewApprovedAt ? ` · disetujui ${formatDate(new Date(order.previewApprovedAt))}` : ""}`,
                    },
                  ]}
                />
                {photos.length ? (
                  <div className="mt-4 flex flex-col gap-2">
                    <p className="text-caption font-medium text-fg-muted">Foto untuk undangan ({photos.length})</p>
                    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {photos.map((pid) => (
                        <li key={pid}>
                          <a href={`/api/admin/foto-pesanan/${pid}`} target="_blank" rel="noopener" className="focus-ring block aspect-square overflow-hidden rounded-card border border-border">
                            {/* eslint-disable-next-line @next/next/no-img-element -- foto privat lewat route admin */}
                            <img src={`/api/admin/foto-pesanan/${pid}`} alt="Foto undangan dari klien" className="size-full object-cover" loading="lazy" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <WaTextReview
            orderId={order.id}
            eventId={order.eventId}
            wa={order.wa}
            {...waInfo}
            appHost={APP_HOST}
          />
          <WaClauseRecordCard orderId={order.id} clause={waClauseState(order)} tz={ev.timezone} todayKey={localDay(new Date(), ev.timezone)} />

          <Card>
            <CardHeader>
              <CardTitle>Daftar Tamu dari Klien</CardTitle>
              <CardDescription>
                {order.draftGuests.length} tamu diunggah · kuota paket {order.packageSnapshot.maxInvites}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {order.draftGuests.length === 0 ? (
                <p className="text-body-sm text-fg-muted">Klien belum mengunggah daftar tamu.</p>
              ) : guestErrors.length ? (
                <Banner tone="warning" icon={<AlertTriangle />} title={`${guestErrors.length} baris bermasalah`}>
                  Pertimbangkan meminta revisi sebelum menyetujui.
                </Banner>
              ) : (
                <Banner tone="success" icon={<CircleCheck />} title="Semua baris valid" />
              )}
              {order.draftGuests.length ? (
                <div className="overflow-x-auto rounded-card border border-border">
                  <table className="w-full min-w-[36rem] text-left text-body-sm">
                    <caption className="sr-only">Daftar tamu pesanan dan hasil validasi</caption>
                    <thead className="bg-gray-50 text-caption text-fg-muted">
                      <tr>
                        <th scope="col" className="px-3 py-2.5 font-semibold">#</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Nama</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">WhatsApp</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Kategori</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {guestCheck.slice(0, 50).map((r, i) => (
                        <tr key={i} className={r.errors.length ? "bg-danger-bg/40" : undefined}>
                          <td className="px-3 py-2.5 tabular-nums text-fg-muted">{i + 1}</td>
                          <td className="px-3 py-2.5 font-medium text-fg">{r.name}</td>
                          <td className="px-3 py-2.5 tabular-nums">{r.phone ? formatPhone(r.phone) : order.draftGuests[i].phone ?? "—"}</td>
                          <td className="px-3 py-2.5">{r.category ?? "—"}</td>
                          <td className="px-3 py-2.5">
                            {r.errors.length ? <span className="text-danger-fg">{r.errors.join(" ")}</span> : <Badge tone="success">Valid</Badge>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {order.draftGuests.length > 50 ? <p className="text-caption text-fg-muted">Menampilkan 50 dari {order.draftGuests.length} baris.</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pembayaran & Invoice</CardTitle>
              <CardDescription>
                Total {formatRupiah(order.totalAmount)} · DP 50% {formatRupiah(order.dpAmount)} · sisa {formatRupiah(computeRemaining(order))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <p className="text-body-sm text-fg-muted">Belum ada tagihan. Tagihan DP dibuat saat klien mengirim pesanan.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {payments.map((p) => {
                    const inv = invoices.find((i) => i.paymentId === p.id);
                    return (
                      <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-col gap-0.5">
                          <p className="flex flex-wrap items-center gap-2 text-body-sm font-semibold text-fg">
                            {p.type === "dp" ? "DP 50%" : "Pelunasan"} · {formatRupiah(p.amount)}
                            <PaymentTransactionBadge status={p.status} />
                          </p>
                          <p className="text-caption text-fg-muted">
                            {METHOD[p.method]} · jatuh tempo {formatDate(new Date(p.dueAt), ev.timezone)}
                            {p.finalDueAt ? ` · batas akhir ${formatDate(new Date(p.finalDueAt), ev.timezone)}` : ""}
                            {p.confirmedBy ? ` · dikonfirmasi ${p.confirmedBy}` : ""}
                          </p>
                          {p.rejectionReason ? <p className="text-caption text-danger-fg">Ditolak: {p.rejectionReason}</p> : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {p.proofUploaded && p.method === "qris_static" ? (
                            <a href={`/api/admin/pembayaran/${p.id}/bukti`} target="_blank" rel="noopener" className="focus-ring inline-flex min-h-11 items-center rounded px-1 text-caption font-semibold text-navy-900 underline underline-offset-2">
                              Lihat bukti
                            </a>
                          ) : null}
                          {inv ? (
                            <a href={`/api/admin/invoice/${inv.id}`} target="_blank" rel="noopener" className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded px-1 text-caption font-semibold text-navy-900 underline underline-offset-2">
                              <FileText aria-hidden className="size-4" />
                              {inv.invoiceNumber}
                            </a>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {order.dpResolution ? (
                <div className="mt-2 flex flex-col gap-3 rounded-card border border-border bg-gray-50 p-4">
                  <p className="flex flex-wrap items-center gap-2 text-body-sm font-semibold text-fg">
                    Nasib DP
                    <Badge tone={DP_RESOLUTION[order.dpResolution].tone}>{DP_RESOLUTION[order.dpResolution].label}</Badge>
                  </p>
                  <p className="text-caption text-fg-muted">
                    {order.dpResolution === "needs_review"
                      ? `Pesanan dihentikan oleh ${order.stoppedBy === "client" ? "klien" : "pihak Digivit"}. Kebijakan: dikembalikan penuh bila bukan kesalahan klien.`
                      : `${order.dpResolutionNote ?? DP_RESOLUTION[order.dpResolution].description}${order.dpResolvedBy ? ` · ${order.dpResolvedBy}` : ""}${order.dpResolvedAt ? `, ${formatDate(new Date(order.dpResolvedAt))}` : ""}`}
                  </p>
                  {order.dpResolution === "needs_review" ? <DpReview orderId={order.id} amount={order.dpAmount} /> : null}
                </div>
              ) : null}
              <Link href="/admin/pembayaran" className="focus-ring mt-2 inline-flex min-h-11 items-center rounded text-body-sm font-semibold text-navy-900 underline underline-offset-4">
                Buka halaman Pembayaran
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Tindakan</CardTitle>
              <CardDescription>{ORDER_STATUS[order.status].description}.</CardDescription>
            </CardHeader>
            <CardContent>
              <OrderActions orderId={order.id} actions={actions} isNew={order.isNew} eventId={event?.id ?? null} hasDp={order.paymentStatus !== "unpaid"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Riwayat Status</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative flex flex-col gap-4 border-l border-border pl-5">
                {logs.map((l) => (
                  <li key={l.id} className="relative flex flex-col gap-1">
                    <span aria-hidden className="absolute -left-[26px] top-1 size-3 rounded-full border-2 border-surface bg-navy-900 ring-1 ring-border" />
                    <OrderStatusBadge status={l.toStatus} className="w-fit" />
                    <p className="text-caption text-fg-muted">
                      {formatDate(new Date(l.createdAt))}, {formatTime(new Date(l.createdAt))} · {ACTOR[l.actor]}
                    </p>
                    {l.note ? <p className="text-body-sm text-fg-body">{l.note}</p> : null}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Catatan Internal</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderNotes orderId={order.id} initial={order.adminNotes} />
            </CardContent>
          </Card>

          {audit.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Log Aktivitas</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-3">
                  {audit.slice(0, 10).map((a) => (
                    <li key={a.id} className="text-body-sm">
                      <p className="text-fg-body">{a.summary}</p>
                      <p className="text-caption text-fg-muted">
                        {a.actor} · {formatDate(new Date(a.createdAt))}, {formatTime(new Date(a.createdAt))}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </AdminPage>
  );
}
