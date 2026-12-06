"use client";

import { useEffect } from "react";

/**
 * Catat "sudah membuka" sekali per sesi browser (dipakai status Antrian Kirim). Lewat JS,
 * bukan saat render, agar crawler pratinjau link (WhatsApp) tidak terhitung.
 */
export function OpenBeacon({ code }: { code: string }) {
  useEffect(() => {
    const key = `dgv_open_${code}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* mode privat: tetap kirim */
    }
    const url = `/g/${code}/buka`;
    if (!navigator.sendBeacon?.(url)) void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
  }, [code]);
  return null;
}
