import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MusicToggle } from "./music-toggle";
import { OpenBeacon } from "./open-beacon";
import { RevealScope } from "./reveal";
import { themeVars, type InvitationView } from "./view";

/**
 * Pembungkus semua template: palet (CSS variable), container query (pratinjau ponsel di
 * editor tetap tampil versi ponsel), animasi muncul, musik (manual), dan beacon "membuka".
 */
export function InvitationShell({ view, radius, className, children, code }: { view: InvitationView; radius: string; className?: string; children: ReactNode; code?: string | null }) {
  return (
    <RevealScope
      className={cn("inv-root @container relative min-h-full w-full overflow-x-clip bg-(--inv-bg) text-[1rem] leading-relaxed text-(--inv-ink)", className)}
      style={{ ...themeVars(view.palette), "--inv-radius": radius } as React.CSSProperties}
    >
      {children}
      {view.music ? <MusicToggle track={view.music} autoplay={view.mode !== "preview"} /> : null}
      {view.mode === "live" && code ? <OpenBeacon code={code} /> : null}
    </RevealScope>
  );
}
