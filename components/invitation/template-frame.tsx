"use client";

import { cn } from "@/lib/utils";
import { cormorant } from "@/templates/undangan/_shared/fonts";
import type { InvitationView } from "@/templates/undangan/_shared/view";
import { TemplateView } from "@/templates/undangan/registry";

/**
 * Pratinjau template ASLI dalam bingkai (editor admin & persetujuan klien). Bingkai memakai
 * `transform` agar elemen `fixed` (tombol musik) menempel di bingkai, bukan di layar, dan
 * `--inv-screen` agar sampul setinggi bingkai. Lebar ponsel memicu tata letak ponsel lewat
 * container query, jadi tampilannya sama dengan di HP tamu.
 */
export function TemplateFrame({ view, device = "mobile", className }: { view: InvitationView; device?: "mobile" | "desktop"; className?: string }) {
  const desktop = device === "desktop";
  return (
    <div
      className={cn(
        cormorant.variable,
        "relative mx-auto w-full overflow-hidden border-navy-900 bg-navy-900 shadow-floating [transform:translateZ(0)]",
        desktop ? "max-w-[1000px] rounded-card-lg border-[6px] border-t-[22px]" : "max-w-[375px] rounded-[28px] border-[6px]",
        className,
      )}
    >
      <div
        className={cn("overflow-y-auto overscroll-contain bg-white", desktop ? "h-[640px]" : "h-[680px]")}
        style={{ "--inv-screen": desktop ? "628px" : "668px" } as React.CSSProperties}
        tabIndex={0}
        aria-label="Pratinjau undangan (bisa digulir)"
      >
        <TemplateView view={view} />
      </div>
    </div>
  );
}
