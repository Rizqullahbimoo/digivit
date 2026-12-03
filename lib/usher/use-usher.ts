"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { evaluateScan, type ScanOutcome } from "@/lib/domain/checkin";
import { walkinFieldErrors, walkinSchema, type WalkinDraft } from "@/lib/domain/walkin";
import { deviceId, localStore, randomId, type LocalMeta, type QueuedOp } from "./local-store";
import type { GuestSummary, ManifestGuest, SyncOp, SyncResponse, SyncResult, UsherApiError, UsherManifest } from "./protocol";

/**
 * Otak perangkat usher (PRD 9.4, 10.3):
 * - Online: setiap scan langsung dikirim; jam check-in dari server.
 * - Offline / server tak terjangkau: validasi terhadap data lokal, simpan di antrean
 *   dengan jam perangkat (ditandai offline), sinkron otomatis saat tersambung lagi.
 * - Tidak pernah menyatakan "tersinkron" sebelum server mengonfirmasi.
 */

const REQUEST_TIMEOUT_MS = 5000;
const REFRESH_ONLINE_MS = 15_000;
const RETRY_OFFLINE_MS = 10_000;
const CHUNK_BYTES = 2_500_000;

export type ScanView = {
  ref: string;
  outcome: ScanOutcome;
  guest: GuestSummary | null;
  at: string | null;
  first: { at: string; by: string } | null;
  offline: boolean;
  companions: number;
};

export type WalkinView = { ok: true; ref: string; name: string; at: string; offline: boolean } | { ok: false; message: string; fieldErrors?: Record<string, string> };

export type AttendanceRow = { key: string; name: string; institution: string | null; category: ManifestGuest["category"]; source: "invited" | "walkin"; at: string; by: string; offline: boolean; pending: boolean };

export type AuthProblem = { kind: "session" | "access"; message: string } | null;

class HttpError extends Error {
  constructor(
    public status: number,
    public body: Partial<UsherApiError>,
  ) {
    super(body.message ?? `HTTP ${status}`);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store", credentials: "same-origin" });
    if (!res.ok) throw new HttpError(res.status, await res.json().catch(() => ({})));
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const isNetworkError = (e: unknown) => !(e instanceof HttpError) || e.status >= 500;

/** Bagi antrean jadi beberapa kiriman agar foto walk-in tidak membuat satu kiriman terlalu besar. */
function chunk(ops: QueuedOp[]) {
  const out: QueuedOp[][] = [];
  let cur: QueuedOp[] = [];
  let size = 0;
  for (const op of ops) {
    const s = JSON.stringify(op).length;
    if (cur.length && (size + s > CHUNK_BYTES || cur.length >= 20)) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(op);
    size += s;
  }
  if (cur.length) out.push(cur);
  return out;
}

/** Hanya kolom protokol yang dikirim; info antrean lokal tetap di perangkat. */
const LOCAL_ONLY = new Set(["token", "queuedAt", "attempts", "lastError"]);
const toWire = (op: QueuedOp): SyncOp => Object.fromEntries(Object.entries(op).filter(([k]) => !LOCAL_ONLY.has(k))) as SyncOp;

export function useUsher(token: string) {
  const base = `/u/${token}/api`;
  const [manifest, setManifest] = useState<UsherManifest | null>(null);
  const [queue, setQueue] = useState<QueuedOp[]>([]);
  const [meta, setMeta] = useState<LocalMeta>({ token, lastSyncAt: null, offlineReadyAt: null });
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthProblem>(null);
  const [loaded, setLoaded] = useState(false);
  const syncingRef = useRef(false);
  const manifestRef = useRef<UsherManifest | null>(null);
  const queueRef = useRef<QueuedOp[]>([]);
  const device = useRef("");

  const handleHttp = useCallback((e: unknown) => {
    if (e instanceof HttpError && (e.status === 401 || e.status === 403)) {
      setAuth({ kind: e.status === 403 ? "access" : "session", message: e.body.message ?? "Sesi berakhir. Masukkan PIN lagi." });
      return true;
    }
    return false;
  }, []);

  const reloadQueue = useCallback(async () => {
    const q = await localStore.listQueue(token);
    queueRef.current = q;
    setQueue(q);
    return q;
  }, [token]);

  const applyManifest = useCallback(
    async (m: UsherManifest) => {
      manifestRef.current = m;
      setManifest(m);
      await localStore.saveManifest(token, m);
    },
    [token],
  );

  const fetchManifest = useCallback(async () => {
    try {
      const m = await request<UsherManifest>(`${base}/manifest`);
      await applyManifest(m);
      setOnline(true);
      return true;
    } catch (e) {
      if (!handleHttp(e) && isNetworkError(e)) setOnline(false);
      return false;
    }
  }, [base, applyManifest, handleHttp]);

  /** Tandai tamu sudah hadir di data lokal tanpa menunggu unduh ulang. */
  const markLocal = useCallback(
    (code: string, at: string, by: string, offline: boolean) => {
      const m = manifestRef.current;
      if (!m) return;
      const next = { ...m, guests: m.guests.map((g) => (g.code === code && !g.checkin ? { ...g, checkin: { at, by, offline } } : g)) };
      void applyManifest(next);
    },
    [applyManifest],
  );

  const flush = useCallback(async () => {
    if (syncingRef.current) return;
    const q = await reloadQueue();
    if (q.length === 0) return;
    syncingRef.current = true;
    setSyncing(true);
    let failed: string | null = null;
    try {
      for (const part of chunk(q.filter((op) => op.attempts < 50 && !op.lastError?.startsWith("Ditolak")))) {
        const res = await request<SyncResponse>(`${base}/sync`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: part.map(toWire) }) });
        const done: string[] = [];
        const keep: QueuedOp[] = [];
        for (const r of res.results) {
          const op = part.find((p) => p.ref === r.ref);
          if (!op) continue;
          if (r.ok) done.push(r.ref);
          else {
            keep.push({ ...op, attempts: op.attempts + 1, lastError: r.retry ? r.message : `Ditolak: ${r.message}` });
            if (!r.retry) failed = r.message;
          }
        }
        await localStore.removeOps(done);
        if (keep.length) await localStore.updateOps(keep);
      }
      const m = { token, lastSyncAt: new Date().toISOString(), offlineReadyAt: (await localStore.loadMeta(token)).offlineReadyAt };
      await localStore.saveMeta(m);
      setMeta(m);
      setOnline(true);
      setSyncError(failed);
      await fetchManifest();
    } catch (e) {
      if (!handleHttp(e)) {
        if (isNetworkError(e)) setOnline(false);
        else setSyncError(e instanceof Error ? e.message : "Sinkronisasi gagal.");
      }
    } finally {
      syncingRef.current = false;
      setSyncing(false);
      await reloadQueue();
    }
  }, [base, token, reloadQueue, fetchManifest, handleHttp]);

  // Muat data lokal dulu (bisa tanpa internet), lalu segarkan dari server.
  useEffect(() => {
    device.current = deviceId();
    let alive = true;
    (async () => {
      const [m, q, mt] = await Promise.all([localStore.loadManifest(token), localStore.listQueue(token), localStore.loadMeta(token)]);
      if (!alive) return;
      if (m) {
        manifestRef.current = m;
        setManifest(m);
      }
      queueRef.current = q;
      setQueue(q);
      setMeta(mt);
      setLoaded(true);
      if (navigator.onLine) {
        await fetchManifest();
        await flush();
      } else setOnline(false);
    })().catch(() => setLoaded(true));
    return () => {
      alive = false;
    };
  }, [token, fetchManifest, flush]);

  // Pantau koneksi: event browser + percobaan berkala (navigator.onLine saja tidak cukup).
  useEffect(() => {
    const goOnline = () => {
      void fetchManifest().then((ok) => {
        if (ok) void flush();
      });
    };
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    const timer = setInterval(
      () => {
        if (document.hidden || auth) return;
        if (queueRef.current.length) void flush();
        else void fetchManifest();
      },
      online ? REFRESH_ONLINE_MS : RETRY_OFFLINE_MS,
    );
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      clearInterval(timer);
    };
  }, [online, auth, fetchManifest, flush]);

  /** Status kehadiran per kode: data server + antrean lokal yang belum terkirim. */
  const pendingByCode = useMemo(() => {
    const map = new Map<string, QueuedOp>();
    for (const op of queue) if (op.kind === "scan" && !map.has(op.code)) map.set(op.code, op);
    return map;
  }, [queue]);

  const findGuest = useCallback((code: string) => manifestRef.current?.guests.find((g) => g.code === code) ?? null, []);

  const defaultCompanions = (g: GuestSummary) => Math.min(g.maxCompanions, g.rsvpCompanions ?? 0);

  const scan = useCallback(
    async (code: string, method: "qr" | "manual_search"): Promise<ScanView> => {
      const ref = randomId();
      const at = new Date().toISOString();
      const local = findGuest(code);
      const companions = local ? defaultCompanions(local) : 0;
      const op: SyncOp = { kind: "scan", ref, code, method, at, offline: false, deviceId: device.current, companions: local ? companions : null };

      if (navigator.onLine && !auth) {
        try {
          const res = await request<SyncResponse>(`${base}/sync`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: [op] }) });
          const r = res.results[0] as Extract<SyncResult, { kind: "scan" }> | Extract<SyncResult, { ok: false }>;
          setOnline(true);
          if (r.ok && r.kind === "scan") {
            if (r.outcome === "valid" && r.at) markLocal(code, r.at, manifestRef.current?.usher.label ?? "Perangkat ini", false);
            return { ref, outcome: r.outcome, guest: r.guest, at: r.at, first: r.first, offline: false, companions: r.guest ? defaultCompanions(r.guest) : 0 };
          }
        } catch (e) {
          if (handleHttp(e)) throw e;
          setOnline(false);
        }
      }

      // Jalur offline: validasi lokal, simpan ke antrean dengan jam perangkat.
      const m = manifestRef.current;
      const pending = pendingByCode.get(code);
      const existing = local?.checkin ?? (pending ? { at: pending.kind === "scan" ? pending.at : at, by: "Perangkat ini (belum sinkron)" } : null);
      const outcome = m ? evaluateScan(local ? { eventId: m.event.id } : null, m.event.id, existing ? { checkedInAt: existing.at } : null) : "unknown";
      if (outcome !== "unknown") {
        await localStore.enqueue(token, { ...op, offline: true });
        await reloadQueue();
      }
      const guest: GuestSummary | null = local ? { id: local.id, code: local.code, name: local.name, institution: local.institution, category: local.category, maxCompanions: local.maxCompanions, rsvpCompanions: local.rsvpCompanions } : null;
      return { ref, outcome, guest, at: outcome === "valid" ? at : null, first: outcome === "duplicate" && existing ? { at: existing.at, by: existing.by } : null, offline: true, companions };
    },
    [auth, base, token, findGuest, markLocal, pendingByCode, reloadQueue, handleHttp],
  );

  /** Ubah jumlah pendamping yang benar-benar hadir (PRD F-CHK-08) untuk check-in yang baru tercatat. */
  const setCompanions = useCallback(
    async (checkinRef: string, count: number) => {
      await localStore.enqueue(token, { kind: "companions", ref: randomId(), checkinRef, count, deviceId: device.current });
      await reloadQueue();
      if (navigator.onLine) void flush();
    },
    [token, reloadQueue, flush],
  );

  const walkin = useCallback(
    async (data: WalkinDraft): Promise<WalkinView> => {
      const m = manifestRef.current;
      const parsed = walkinSchema({ photoRequired: m?.event.settings.walkinPhotoRequired ?? false }).safeParse(data);
      if (!parsed.success) return { ok: false, message: "Periksa kembali isian yang ditandai.", fieldErrors: walkinFieldErrors(parsed.error) };
      const ref = randomId();
      const at = new Date().toISOString();
      const op: SyncOp = { kind: "walkin", ref, at, offline: false, deviceId: device.current, data };
      if (navigator.onLine && !auth) {
        try {
          const res = await request<SyncResponse>(`${base}/sync`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: [op] }) });
          const r = res.results[0];
          setOnline(true);
          if (r.ok && r.kind === "walkin") {
            void fetchManifest();
            return { ok: true, ref, name: r.guest.name, at: r.at, offline: false };
          }
          if (!r.ok && !r.retry) return { ok: false, message: r.message, fieldErrors: r.fieldErrors };
        } catch (e) {
          if (handleHttp(e)) return { ok: false, message: "Sesi berakhir. Masukkan PIN lagi." };
          setOnline(false);
        }
      }
      await localStore.enqueue(token, { ...op, offline: true });
      await reloadQueue();
      return { ok: true, ref, name: parsed.data.name, at, offline: true };
    },
    [auth, base, token, fetchManifest, reloadQueue, handleHttp],
  );

  /** "Siapkan mode offline": unduh data tamu + simpan halaman & aset di service worker. */
  const prepareOffline = useCallback(async () => {
    const ok = await fetchManifest();
    if (!ok) return { ok: false as const, message: "Tidak bisa mengunduh daftar tamu. Periksa koneksi lalu coba lagi." };
    let pageCached = false;
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.active) {
        const urls = [location.pathname, ...performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(location.origin) && u.includes("/_next/static/"))];
        pageCached = await new Promise<boolean>((resolve) => {
          const ch = new MessageChannel();
          ch.port1.onmessage = (ev) => resolve(Boolean(ev.data?.ok));
          reg.active!.postMessage({ type: "precache", urls }, [ch.port2]);
          setTimeout(() => resolve(false), 15_000);
        });
      }
    } catch {
      pageCached = false;
    }
    const m = { ...(await localStore.loadMeta(token)), offlineReadyAt: new Date().toISOString() };
    await localStore.saveMeta(m);
    setMeta(m);
    return { ok: true as const, pageCached, guests: manifestRef.current?.guests.length ?? 0 };
  }, [token, fetchManifest]);

  const discardFailed = useCallback(
    async (ref: string) => {
      await localStore.removeOps([ref]);
      await reloadQueue();
    },
    [reloadQueue],
  );

  const clearDevice = useCallback(async () => {
    await localStore.clearToken(token);
    manifestRef.current = null;
    setManifest(null);
    await reloadQueue();
  }, [token, reloadQueue]);

  const attendance = useMemo<AttendanceRow[]>(() => {
    const rows: AttendanceRow[] = [];
    for (const g of manifest?.guests ?? []) {
      if (g.checkin) rows.push({ key: g.id, name: g.name, institution: g.institution, category: g.category, source: g.source, at: g.checkin.at, by: g.checkin.by, offline: g.checkin.offline, pending: false });
      else {
        const p = pendingByCode.get(g.code);
        if (p && p.kind === "scan") rows.push({ key: p.ref, name: g.name, institution: g.institution, category: g.category, source: g.source, at: p.at, by: "Perangkat ini", offline: true, pending: true });
      }
    }
    for (const op of queue) {
      if (op.kind === "walkin") rows.push({ key: op.ref, name: op.data.name, institution: op.data.institution || null, category: null, source: "walkin", at: op.at, by: "Perangkat ini", offline: true, pending: true });
    }
    return rows.sort((a, b) => b.at.localeCompare(a.at));
  }, [manifest, queue, pendingByCode]);

  const stats = useMemo(() => {
    const invited = manifest?.guests.filter((g) => g.source === "invited") ?? [];
    const arrived = attendance.filter((r) => r.source === "invited").length;
    return { invited: invited.length, arrived, walkin: attendance.filter((r) => r.source === "walkin").length };
  }, [manifest, attendance]);

  const pendingCount = queue.length;
  const failedOps = queue.filter((q) => q.lastError?.startsWith("Ditolak"));

  const syncState: "online" | "offline" | "pending" | "syncing" | "done" | "failed" = syncing
    ? "syncing"
    : !online
      ? "offline"
      : syncError || failedOps.length
        ? "failed"
        : pendingCount > 0
          ? "pending"
          : meta.lastSyncAt
            ? "done"
            : "online";

  return {
    loaded,
    manifest,
    queue,
    pendingCount,
    failedOps,
    meta,
    online,
    syncing,
    syncState,
    syncError,
    auth,
    attendance,
    stats,
    pendingByCode,
    scan,
    setCompanions,
    walkin,
    flush,
    fetchManifest,
    prepareOffline,
    discardFailed,
    clearDevice,
  };
}
