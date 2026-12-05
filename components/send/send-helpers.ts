"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { SendMode } from "@/lib/domain/send-queue";
import { WA_WINDOW_NAME } from "@/lib/domain/send-queue";

/** ID tab browser (sessionStorage) untuk kunci baris per operator per tab (F-WAQ-26). */
export function useTabId() {
  const [id] = useState(() => {
    if (typeof window === "undefined") return "tab-ssr";
    let v = sessionStorage.getItem("dgv_tab");
    if (!v) {
      v = `tab-${crypto.randomUUID().slice(0, 12)}`;
      sessionStorage.setItem("dgv_tab", v);
    }
    return v;
  });
  return id;
}

/** Jam berdetak tiap detik untuk hitung mundur; mulai dari waktu server agar tidak beda saat hidrasi. */
export function useNow(serverNowIso: string) {
  const [now, setNow] = useState(() => Date.parse(serverNowIso));
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [serverNowIso]);
  return now;
}

export function formatCountdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * F-WAQ-14: buka jendela WhatsApp SECARA SINKRON saat tombol ditekan (agar tidak diblokir popup
 * blocker), lalu isi alamatnya setelah server mengizinkan. Satu jendela bernama dipakai ulang.
 */
export async function openChatAfterClaim(claim: () => Promise<{ ok: boolean; message: string; data?: { link: string } }>) {
  const w = window.open("about:blank", WA_WINDOW_NAME);
  if (w) {
    try {
      w.opener = null;
    } catch {
      /* abaikan */
    }
  }
  const res = await claim();
  if (!res.ok || !res.data) {
    w?.close();
    return { ...res, opened: false as const, link: null };
  }
  if (w) {
    w.location.href = res.data.link;
    return { ...res, opened: true as const, link: res.data.link };
  }
  return { ...res, opened: false as const, link: res.data.link };
}

/** Abaikan pintasan keyboard saat mengetik di isian atau saat dialog terbuka. */
export function shortcutAllowed(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return false;
  if (document.querySelector("[role=dialog]")) return false;
  return true;
}

/** Cara membuka chat (WhatsApp Web / HP) diingat per browser. */
const MODE_KEY = "dgv_send_mode";
const MODE_EVENT = "dgv-send-mode";
export function useSendMode(): [SendMode, (m: SendMode) => void] {
  const mode = useSyncExternalStore(
    (cb) => {
      window.addEventListener(MODE_EVENT, cb);
      window.addEventListener("storage", cb);
      return () => {
        window.removeEventListener(MODE_EVENT, cb);
        window.removeEventListener("storage", cb);
      };
    },
    () => (localStorage.getItem(MODE_KEY) === "mobile" ? "mobile" : "web"),
    () => "web" as const,
  );
  const set = (m: SendMode) => {
    localStorage.setItem(MODE_KEY, m);
    window.dispatchEvent(new Event(MODE_EVENT));
  };
  return [mode, set];
}
