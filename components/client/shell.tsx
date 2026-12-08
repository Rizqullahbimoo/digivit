"use client";

import { ClipboardList, Home, LayoutGrid, LogOut, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useTransition, type ReactNode } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { clientLogout } from "@/lib/actions/client";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/klien", label: "Beranda", icon: Home },
  { href: "/klien/pesanan", label: "Pesanan Saya", icon: ClipboardList },
  { href: "/klien/katalog", label: "Katalog", icon: LayoutGrid },
  { href: "/klien/profil", label: "Profil", icon: UserRound },
];

const isActive = (path: string, href: string) => (href === "/klien" ? path === "/klien" : path.startsWith(href));

/**
 * Kerangka portal klien (desain 7: friendly, premium, guided). Header ringan, navigasi
 * atas di desktop dan bar bawah di mobile (target sentuh ≥ 44px).
 */
export function ClientShell({ children, user }: { children: ReactNode; user: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-canvas">
      <a href="#konten" className="sr-only z-50 rounded-button bg-surface px-4 py-3 text-body-sm font-semibold text-navy-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:shadow-floating">
        Lewati ke konten
      </a>
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/klien" className="focus-ring flex h-11 items-center rounded-button" aria-label="Digivit — Beranda portal">
            <LogoMark className="h-8 sm:hidden" />
            <Logo className="hidden h-7 sm:block" />
          </Link>
          <Suspense fallback={<TopNav path="" />}>
            <TopNavActive />
          </Suspense>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/klien/pesanan/baru">
                <Plus aria-hidden />
                Pesan Undangan
              </Link>
            </Button>
            {user}
          </div>
        </div>
      </header>
      <main id="konten" tabIndex={-1} className="flex-1 pb-24 outline-none md:pb-0">
        {children}
      </main>
      <Suspense fallback={<BottomNav path="" />}>
        <BottomNavActive />
      </Suspense>
    </div>
  );
}

function TopNavActive() {
  return <TopNav path={usePathname()} />;
}

function TopNav({ path }: { path: string }) {
  return (
    <nav aria-label="Navigasi portal" className="ml-4 hidden md:block">
      <ul className="flex items-center gap-1">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={isActive(path, n.href) ? "page" : undefined}
              className={cn(
                "focus-ring flex min-h-11 items-center rounded-button px-3 text-body-sm font-medium transition-colors",
                isActive(path, n.href) ? "bg-gray-100 text-navy-900" : "text-fg-muted hover:bg-gray-50 hover:text-fg",
              )}
            >
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function BottomNavActive() {
  return <BottomNav path={usePathname()} />;
}

function BottomNav({ path }: { path: string }) {
  const items = [NAV[0], NAV[1], { href: "/klien/pesanan/baru", label: "Pesan", icon: Plus }, NAV[2], NAV[3]];
  return (
    <nav aria-label="Navigasi portal" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((n) => {
          const active = n.href === "/klien/pesanan/baru" ? path === n.href : isActive(path, n.href) && !path.startsWith("/klien/pesanan/baru");
          const Icon = n.icon;
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn("focus-ring flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", active ? "text-navy-900" : "text-fg-muted")}
              >
                <Icon aria-hidden className={cn("size-5", active && "text-gold-700")} />
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function UserMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="focus-ring flex size-11 items-center justify-center rounded-full bg-navy-900 text-body-sm font-semibold text-white" aria-label={`Menu akun ${name}`}>
          {initials || "K"}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <span className="block truncate text-body-sm font-semibold text-fg">{name}</span>
          <span className="block truncate text-caption font-normal text-fg-muted">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/klien/profil")}>
          <UserRound aria-hidden />
          Profil & kata sandi
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={pending}
          onSelect={() =>
            start(async () => {
              await clientLogout();
              router.replace("/klien/masuk");
              router.refresh();
            })
          }
        >
          <LogOut aria-hidden />
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
