"use client";

import { LogOut, Menu, Search, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Suspense, useState, type ReactNode } from "react";
import { LogoMark, Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { signOutAdmin } from "@/lib/actions/admin-auth";
import { ADMIN_NAV, isActive } from "./nav";

type Badges = Partial<Record<"orders" | "payments", ReactNode>>;
export type AdminAccount = { name: string; email: string; demo: boolean };

/**
 * Kerangka panel admin (prompt desain 8.1 & 8.9):
 * desktop ≥1024 sidebar penuh, tablet 768–1023 sidebar ringkas (ikon), mobile sidebar jadi drawer.
 */
export function AdminShell({
  children,
  account,
  badges,
  notifications,
  today,
}: {
  children: ReactNode;
  account: AdminAccount;
  badges: Badges;
  notifications: ReactNode;
  today: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-1 bg-canvas">
      <a
        href="#konten"
        className="sr-only z-50 rounded-button bg-surface px-4 py-3 text-body-sm font-semibold text-navy-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:shadow-floating"
      >
        Lewati ke konten
      </a>

      {/* Sidebar tablet (ringkas) & desktop (penuh) */}
      <aside
        aria-label="Navigasi admin"
        className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col bg-navy-900 text-white md:flex lg:w-64"
      >
        <div className="flex h-16 shrink-0 items-center justify-center border-b border-white/10 lg:justify-start lg:px-5">
          <Link href="/admin" className="focus-ring flex h-11 items-center rounded-button" aria-label="Digivit Admin — Dashboard">
            <LogoMark tone="inverse" className="h-8 lg:hidden" />
            <Logo tone="inverse" className="hidden h-7 lg:block" />
          </Link>
        </div>
        <NavList badges={badges} compactOnTablet />
        <DemoNote className="hidden lg:block" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:pl-[76px] lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-surface/85 sm:gap-3 sm:px-5">
          <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DialogPrimitive.Trigger asChild>
              <Button variant="tertiary" size="icon" className="md:hidden" aria-label="Buka menu">
                <Menu />
              </Button>
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-navy-900/50 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
              <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,85vw)] flex-col bg-navy-900 text-white shadow-modal outline-none data-[state=open]:animate-fade-in">
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 pl-5 pr-2">
                  <DialogPrimitive.Title className="sr-only">Menu admin</DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">Navigasi panel admin Digivit</DialogPrimitive.Description>
                  <Logo tone="inverse" className="h-7" />
                  <DialogPrimitive.Close asChild>
                    <Button variant="tertiary" size="icon" className="text-white hover:bg-white/10" aria-label="Tutup menu">
                      <X />
                    </Button>
                  </DialogPrimitive.Close>
                </div>
                <NavList badges={badges} onNavigate={() => setDrawerOpen(false)} />
                <DemoNote />
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>

          <Link href="/admin" className="focus-ring flex h-11 items-center rounded-button md:hidden" aria-label="Dashboard">
            <LogoMark className="h-7" />
          </Link>

          <GlobalSearch />

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <div className="hidden text-right xl:block">{today}</div>
            {notifications}
            <ProfileMenu account={account} />
          </div>
        </header>

        <main id="konten" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}

type NavListProps = { badges: Badges; compactOnTablet?: boolean; onNavigate?: () => void };

/** Penanda menu aktif membaca URL; dibungkus Suspense agar kerangka tetap bisa di-prerender. */
function NavList(props: NavListProps) {
  return (
    <Suspense fallback={<NavListView {...props} pathname="" />}>
      <NavListActive {...props} />
    </Suspense>
  );
}

function NavListActive(props: NavListProps) {
  const pathname = usePathname();
  return <NavListView {...props} pathname={pathname} />;
}

function NavListView({ badges, compactOnTablet = false, onNavigate, pathname }: NavListProps & { pathname: string }) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="flex flex-col gap-5">
        {ADMIN_NAV.map((section) => (
          <li key={section.group}>
            <p className={cn("mb-1.5 px-3 text-caption font-semibold uppercase tracking-wider text-white/55", compactOnTablet && "sr-only lg:not-sr-only")}>
              {section.group}
            </p>
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                const badge = item.countKey ? badges[item.countKey] : null;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={compactOnTablet ? item.label : undefined}
                      className={cn(
                        "focus-ring relative flex min-h-11 items-center gap-3 rounded-button px-3 text-body-sm font-medium transition-colors",
                        compactOnTablet && "justify-center lg:justify-start",
                        active ? "bg-white/12 text-white" : "text-white/75 hover:bg-white/[0.06] hover:text-white",
                      )}
                    >
                      {active ? <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-gold-500" /> : null}
                      <Icon aria-hidden className="size-5 shrink-0" />
                      <span className={cn(compactOnTablet && "sr-only lg:not-sr-only")}>{item.label}</span>
                      {badge ? (
                        <span className={cn("ml-auto", compactOnTablet && "absolute right-1.5 top-1 lg:static lg:ml-auto")}>{badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function DemoNote({ className }: { className?: string }) {
  return (
    <div className={cn("m-3 rounded-card border border-gold-500/30 bg-white/[0.04] p-3 text-caption text-white/80", className)}>
      <p className="font-semibold text-gold-200">Mode DEMO</p>
      <p>Data contoh di memori server. Belum tersambung ke basis data, pembayaran, atau WhatsApp.</p>
    </div>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 sm:max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        if (v) router.push(`/admin/cari?q=${encodeURIComponent(v)}`);
      }}
    >
      <label htmlFor="cari-global" className="sr-only">
        Cari pesanan, acara, atau tamu
      </label>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
      <input
        id="cari-global"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari pesanan, acara, tamu…"
        className="focus-ring h-11 w-full rounded-input border border-border-strong bg-surface pl-9 pr-3 text-body-sm text-fg placeholder:text-fg-placeholder"
      />
    </form>
  );
}

function ProfileMenu({ account }: { account: AdminAccount }) {
  const initials =
    account.name
      .replace(/(.*?)/g, "")
      .trim()
      .split(/s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "AD";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Menu profil"
          className="focus-ring flex size-11 items-center justify-center rounded-full"
        >
          <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-navy-900 text-body-sm font-semibold text-white">
            {initials}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate text-body-sm font-semibold text-fg">{account.name}</span>
          <span className="block truncate text-caption font-normal text-fg-muted">{account.demo ? "Akun DEMO" : account.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/admin/pengaturan">
            <Settings />
            Pengaturan
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            void signOutAdmin();
          }}
        >
          <LogOut />
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
