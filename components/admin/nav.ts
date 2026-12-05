import {
  BarChart3,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MessageSquareText,
  Package,
  Receipt,
  Send,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; countKey?: "orders" | "payments" };

/** Menu sidebar admin (prompt desain 8.1 + Paket dari PRD A14). */
export const ADMIN_NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Operasional",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/pesanan", label: "Pesanan", icon: Receipt, countKey: "orders" },
      { href: "/admin/acara", label: "Acara", icon: CalendarDays },
      { href: "/admin/tamu", label: "Tamu", icon: Users },
    ],
  },
  {
    group: "Undangan",
    items: [
      { href: "/admin/template", label: "Template", icon: LayoutTemplate },
      { href: "/admin/undangan", label: "Undangan", icon: Mail },
      { href: "/admin/teks-undangan", label: "Teks Undangan", icon: MessageSquareText },
      { href: "/admin/antrian", label: "Antrian Kirim", icon: Send },
    ],
  },
  {
    group: "Keuangan & Laporan",
    items: [
      { href: "/admin/pembayaran", label: "Pembayaran", icon: CreditCard, countKey: "payments" },
      { href: "/admin/paket", label: "Paket", icon: Package },
      { href: "/admin/laporan", label: "Laporan", icon: BarChart3 },
    ],
  },
  {
    group: "Sistem",
    items: [{ href: "/admin/pengaturan", label: "Pengaturan", icon: Settings }],
  },
];

export function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}
