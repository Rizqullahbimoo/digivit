import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";
import { NotificationMenu } from "@/components/admin/notification-menu";
import { getDashboard, getNavCounts } from "@/lib/data/repo";
import { requireAdmin } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { PageLoading } from "@/components/ui/state";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin Digivit" },
  robots: { index: false, follow: false },
};

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PageLoading label="Memeriksa akses admin…" className="min-h-dvh flex-1" />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

/**
 * Konten panel (termasuk badge & notifikasi) baru dirender setelah sesi admin sah.
 * proxy.ts hanya memastikan ada sesi; akun non-admin (mis. klien) ditolak di sini.
 */
async function AdminGate({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return (
    <AdminShell
      account={{ name: admin.name, email: admin.email, demo: admin.demo }}
      badges={{
        orders: (
          <Suspense fallback={null}>
            <NavCount kind="orders" />
          </Suspense>
        ),
        payments: (
          <Suspense fallback={null}>
            <NavCount kind="payments" />
          </Suspense>
        ),
      }}
      notifications={
        <Suspense fallback={<NotificationMenu items={[]} />}>
          <Notifications />
        </Suspense>
      }
      today={
        <Suspense fallback={null}>
          <Today />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}

async function NavCount({ kind }: { kind: "orders" | "payments" }) {
  const counts = await getNavCounts();
  const n = counts[kind];
  if (!n) return null;
  return (
    <span className="flex min-w-5 items-center justify-center rounded-pill bg-gold-500 px-1.5 text-[11px] font-bold leading-5 text-navy-900">
      <span aria-hidden>{n}</span>
      <span className="sr-only">, {n} menunggu verifikasi</span>
    </span>
  );
}

async function Notifications() {
  const d = await getDashboard();
  const items = [
    ...d.attention.newOrders.map((o) => ({
      id: `n-${o.id}`,
      href: `/admin/pesanan/${o.id}`,
      title: `Pesanan baru ${o.orderNumber}`,
      detail: o.eventDetails.name,
    })),
    ...d.attention.paymentsToVerify.map((p) => ({
      id: `p-${p.id}`,
      href: `/admin/pembayaran?status=awaiting_verification`,
      title: `Bukti ${p.type === "dp" ? "DP" : "pelunasan"} perlu diverifikasi`,
      detail: `${p.order.orderNumber} · ${formatRupiah(p.amount)}`,
    })),
    ...d.attention.unpaidNearEvent.map((o) => ({
      id: `u-${o.id}`,
      href: `/admin/pesanan/${o.id}`,
      title: "Belum lunas mendekati hari-H",
      detail: `${o.orderNumber} · ${o.eventDetails.name}`,
    })),
  ];
  return <NotificationMenu items={items} />;
}

async function Today() {
  await getNavCounts();
  const now = new Date();
  const date = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(now);
  return (
    <>
      <p className="text-caption text-fg-muted">Hari ini (WIB)</p>
      <p className="text-body-sm font-semibold text-fg">{date}</p>
    </>
  );
}
