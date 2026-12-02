import { ArrowRight, CalendarDays, ClipboardList, CreditCard, ScanLine, Users } from "lucide-react";
import Link from "next/link";
import {
  Badge,
  BroadcastStatusBadge,
  CheckinStatusBadge,
  DeliveryStatusBadge,
  InvitationStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentTransactionBadge,
  RsvpStatusBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { DEMO_PRICING } from "@/config/demo";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import {
  BROADCAST_STATUS,
  CHECKIN_STATUS,
  DELIVERY_STATUS,
  INVITATION_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_TRANSACTION_STATUS,
  RSVP_STATUS,
} from "@/lib/status";
import { Code, Section, Specimen, Sub } from "./section";

const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];

export function CardsSection() {
  const dp = (DEMO_PRICING.packageTotal * DEMO_PRICING.dpPercent) / 100;
  const sample = new Date("2026-12-19T12:00:00Z");
  return (
    <Section
      id="card"
      eyebrow="07 · Komponen"
      title="Card"
      description={
        <>
          Putih, border gray-200, radius 14–20px, shadow minimal. Hierarki: label → nilai → teks pendukung, ikon dan
          aksi opsional. Komponen: <Code>components/ui/card.tsx</Code>. Angka di bawah adalah <strong>DEMO</strong>.
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Pesanan" value="24" supporting="Contoh data · DEMO" icon={<ClipboardList />} />
        <StatCard label="Menunggu Verifikasi" value="3" supporting="Perlu dicek admin · DEMO" icon={<CreditCard />} />
        <StatCard label="Acara Aktif" value="5" supporting="Bulan ini · DEMO" icon={<CalendarDays />} />
        <StatCard
          label="Kehadiran Hari Ini"
          value="186"
          supporting="dari 300 tamu · DEMO"
          icon={<ScanLine />}
          action={
            <Button asChild variant="tertiary" size="sm" className="-ml-3">
              <Link href="#tabel">
                Lihat daftar hadir
                <ArrowRight />
              </Link>
            </Button>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status="awaiting_client_approval" />
              <PaymentStatusBadge status="dp" />
            </div>
            <CardTitle className="mt-2">Pernikahan Demo A &amp; B</CardTitle>
            <CardDescription>
              DGV-2612-0001 · {formatDate(sample)} · {formatTime(sample)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-body-sm text-fg-body">
              Undangan Anda siap ditinjau. Setujui pratinjau agar undangan bisa masuk proses pengiriman.
            </p>
          </CardContent>
          <CardFooter>
            <Button size="sm">Tinjau Pratinjau</Button>
            <Button size="sm" variant="tertiary">
              Detail Pesanan
            </Button>
          </CardFooter>
        </Card>

        <Card size="lg" className="bg-ivory">
          <CardHeader>
            <p className="text-caption font-semibold uppercase tracking-[0.14em] text-gold-700">Ringkasan tagihan</p>
            <CardTitle>Invoice DP</CardTitle>
            <CardDescription>Contoh harga — bukan harga paket resmi.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-2 text-body-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">Total paket</dt>
                <dd className="font-medium tabular-nums text-fg">{formatRupiah(DEMO_PRICING.packageTotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">DP {DEMO_PRICING.dpPercent}%</dt>
                <dd className="font-semibold tabular-nums text-fg">{formatRupiah(dp)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-gold-200 pt-2">
                <dt className="text-fg-muted">Sisa pembayaran</dt>
                <dd className="font-medium tabular-nums text-fg">{formatRupiah(DEMO_PRICING.packageTotal - dp)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card interactive className="flex flex-col">
          <CardHeader>
            <span aria-hidden className="mb-2 flex size-10 items-center justify-center rounded-input bg-gold-200/60 text-gold-700">
              <Users className="size-5" />
            </span>
            <CardTitle>Card interaktif</CardTitle>
            <CardDescription>Hover: naik 2px dan shadow floating (200ms). Gunakan untuk pilihan paket/template.</CardDescription>
          </CardHeader>
          <CardContent className="mt-auto">
            <Badge tone="gold">Rekomendasi</Badge>
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

export function BadgesSection() {
  const groups = [
    { title: "Status pesanan", source: "PRD 4.3", items: keys(ORDER_STATUS).map((k) => <OrderStatusBadge key={k} status={k} />) },
    { title: "Status pembayaran pesanan", source: "PRD 4.4", items: keys(PAYMENT_STATUS).map((k) => <PaymentStatusBadge key={k} status={k} />) },
    { title: "Status transaksi pembayaran", source: "PRD 11.2 payments", items: keys(PAYMENT_TRANSACTION_STATUS).map((k) => <PaymentTransactionBadge key={k} status={k} />) },
    { title: "Status undangan", source: "PRD 11.2 invitations", items: keys(INVITATION_STATUS).map((k) => <InvitationStatusBadge key={k} status={k} />) },
    { title: "Status broadcast", source: "PRD 11.2 broadcasts", items: keys(BROADCAST_STATUS).map((k) => <BroadcastStatusBadge key={k} status={k} />) },
    { title: "Status kirim per tamu", source: "PRD 11.2 broadcast_recipients", items: keys(DELIVERY_STATUS).map((k) => <DeliveryStatusBadge key={k} status={k} />) },
    { title: "RSVP", source: "PRD 11.2 rsvps", items: keys(RSVP_STATUS).map((k) => <RsvpStatusBadge key={k} status={k} />) },
    { title: "Check-in", source: "PRD 11.2 checkins", items: keys(CHECKIN_STATUS).map((k) => <CheckinStatusBadge key={k} status={k} />) },
  ];
  return (
    <Section
      id="badge"
      eyebrow="08 · Komponen"
      title="Status badge"
      description={
        <>
          Badge pill dengan titik warna + teks; warna tidak pernah menjadi satu-satunya penanda. Status pesanan dan
          pembayaran selalu terpisah. Label & warna di <Code>lib/status.ts</Code>, mengikuti enum PRD.
        </>
      }
    >
      <Specimen>
        <ul className="flex flex-col divide-y divide-border">
          {groups.map((g) => (
            <li key={g.title} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-start">
              <div className="w-56 shrink-0">
                <p className="text-body-sm font-semibold text-fg">{g.title}</p>
                <p className="text-caption text-fg-muted">{g.source}</p>
              </div>
              <div className="flex flex-wrap gap-2">{g.items}</div>
            </li>
          ))}
        </ul>
      </Specimen>
      <Sub title="Tone dasar">
        <div className="flex flex-wrap gap-2">
          {(["neutral", "navy", "gold", "success", "warning", "danger", "info"] as const).map((t) => (
            <Badge key={t} tone={t} dot>
              {t}
            </Badge>
          ))}
        </div>
      </Sub>
    </Section>
  );
}
