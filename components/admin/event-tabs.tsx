"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { seg: "", label: "Ringkasan" },
  { seg: "tamu", label: "Tamu" },
  { seg: "undangan", label: "Undangan" },
  { seg: "antrian", label: "Antrian Kirim" },
  { seg: "check-in", label: "Check-in" },
  { seg: "laporan", label: "Laporan" },
  { seg: "akses", label: "Tim Usher & Klien" },
] as const;

/** Tab detail acara (prompt desain 8.3). Bisa digeser horizontal di mobile. */
export function EventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/admin/acara/${eventId}`;
  return (
    <nav aria-label="Bagian acara" className="overflow-x-auto px-2 sm:px-4 lg:px-6 [scrollbar-width:none]">
      <ul className="flex min-w-max gap-1">
        {TABS.map((t) => {
          const href = t.seg ? `${base}/${t.seg}` : base;
          const active = t.seg ? pathname.startsWith(href) : pathname === base;
          return (
            <li key={t.seg}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-ring relative flex h-12 items-center rounded-t-button px-3 text-body-sm font-medium transition-colors",
                  active ? "text-navy-900" : "text-fg-muted hover:text-navy-900",
                )}
              >
                {t.label}
                {active ? <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-gold-500" /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
