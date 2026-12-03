"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export type NotificationItem = { id: string; href: string; title: string; detail: string };

/** Notifikasi = hal yang menunggu tindakan admin (bukan riwayat pesan). */
export function NotificationMenu({ items }: { items: NotificationItem[] }) {
  const count = items.length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={count ? `Notifikasi, ${count} perlu tindakan` : "Notifikasi, tidak ada yang baru"}
          className="btn-raised focus-ring relative flex size-11 items-center justify-center rounded-button border border-gray-200 bg-white text-navy-900 hover:bg-gray-50"
        >
          <Bell aria-hidden className="size-5" />
          {count ? (
            <span aria-hidden className="absolute right-1.5 top-1.5 flex min-w-5 items-center justify-center rounded-pill bg-danger px-1 text-[11px] font-semibold leading-5 text-white">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-1.5rem)]">
        <DropdownMenuLabel>Perlu tindakan</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {count === 0 ? (
          <p className="px-3 py-4 text-body-sm text-fg-muted">Semua beres. Tidak ada yang menunggu tindakan.</p>
        ) : (
          items.map((n) => (
            <DropdownMenuItem key={n.id} asChild className="items-start py-2.5">
              <Link href={n.href}>
                <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-gold-500" />
                <span className="flex flex-col">
                  <span className="font-semibold text-fg">{n.title}</span>
                  <span className="text-caption font-normal text-fg-muted">{n.detail}</span>
                </span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
