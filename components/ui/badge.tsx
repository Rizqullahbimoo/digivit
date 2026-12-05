import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import {
  BROADCAST_STATUS,
  CHECKIN_STATUS,
  DELIVERY_STATUS,
  INVITATION_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_TRANSACTION_STATUS,
  RSVP_STATUS,
  WA_TEXT_STATUS,
  type BadgeTone,
  type BroadcastStatus,
  type CheckinStatus,
  type DeliveryStatus,
  type InvitationStatus,
  type OrderStatus,
  type PaymentStatus,
  type PaymentTransactionStatus,
  type RsvpStatus,
  type WaTextStatus,
} from "@/lib/status";
import { cn } from "@/lib/utils";

/** Badge pill (prompt desain 4.4). Teks selalu ada, warna bukan satu-satunya penanda. */
export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill border px-2.5 py-0.5 text-caption",
  {
    variants: {
      tone: {
        neutral: "border-gray-200 bg-gray-100 text-gray-700",
        navy: "border-navy-900/10 bg-navy-900/[0.06] text-navy-900",
        gold: "border-gold-500/40 bg-gold-200/50 text-gold-700",
        success: "border-success/20 bg-success-bg text-success-fg",
        warning: "border-warning/25 bg-warning-bg text-warning-fg",
        danger: "border-danger/20 bg-danger-bg text-danger-fg",
        info: "border-info/20 bg-info-bg text-info-fg",
      } satisfies Record<BadgeTone, string>,
    },
    defaultVariants: { tone: "neutral" },
  },
);

const dotColor: Record<BadgeTone, string> = {
  neutral: "bg-gray-500",
  navy: "bg-navy-900",
  gold: "bg-gold-500",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function Badge({
  tone,
  dot = false,
  className,
  children,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot ? <span aria-hidden className={cn("size-1.5 rounded-full", dotColor[tone ?? "neutral"])} /> : null}
      {children}
    </span>
  );
}

/* ---------- Badge status siap pakai (label & warna dari lib/status.ts) ---------- */

type Def = { label: string; tone: BadgeTone; description: string };

function make<K extends string>(map: Record<K, Def>, prefix: string) {
  function StatusBadge({ status, className }: { status: K; className?: string }) {
    const def = map[status];
    return (
      <Badge tone={def.tone} dot className={className} title={def.description || undefined}>
        <span className="sr-only">{prefix}: </span>
        {def.label}
      </Badge>
    );
  }
  return StatusBadge;
}

export const OrderStatusBadge = make<OrderStatus>(ORDER_STATUS, "Status pesanan");
export const PaymentStatusBadge = make<PaymentStatus>(PAYMENT_STATUS, "Status pembayaran");
export const PaymentTransactionBadge = make<PaymentTransactionStatus>(PAYMENT_TRANSACTION_STATUS, "Status transaksi");
export const InvitationStatusBadge = make<InvitationStatus>(INVITATION_STATUS, "Status undangan");
export const BroadcastStatusBadge = make<BroadcastStatus>(BROADCAST_STATUS, "Status broadcast");
export const DeliveryStatusBadge = make<DeliveryStatus>(DELIVERY_STATUS, "Status kirim");
export const RsvpStatusBadge = make<RsvpStatus>(RSVP_STATUS, "RSVP");
export const CheckinStatusBadge = make<CheckinStatus>(CHECKIN_STATUS, "Kehadiran");
export const WaTextStatusBadge = make<WaTextStatus>(WA_TEXT_STATUS, "Teks WhatsApp");
