/*
 * Service worker halaman usher (PRD 9.4): halaman scan bisa dibuka tanpa internet
 * setelah "Siapkan mode offline". Lingkup: /u/ saja.
 * - Navigasi /u/...: jaringan dulu, cadangan dari cache.
 * - /_next/static/...: cache dulu (nama file sudah ber-hash).
 * - API (/u/<token>/api/...): TIDAK pernah di-cache; data tamu disimpan di IndexedDB.
 */
const CACHE = "digivit-usher-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("digivit-usher-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (e) => {
  if (e.data?.type !== "precache") return;
  const urls = [...new Set((e.data.urls || []).filter((u) => typeof u === "string"))].slice(0, 300);
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(urls.map((u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? c.put(u, r) : null)))))
      .then((rs) => e.ports[0]?.postMessage({ ok: rs.every((r) => r.status === "fulfilled") }))
      .catch(() => e.ports[0]?.postMessage({ ok: false })),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/^\/u\/[^/]+\/api\//.test(url.pathname)) return;

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate" && url.pathname.startsWith("/u/")) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) caches.open(CACHE).then((c) => c.put(url.pathname, res.clone()));
          return res;
        })
        .catch(() =>
          caches.match(url.pathname).then(
            (hit) =>
              hit ||
              new Response(
                '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Offline</title><body style="font:16px system-ui;padding:24px;background:#0f172a;color:#fff"><h1>Tidak ada koneksi</h1><p>Halaman ini belum disiapkan untuk mode offline. Sambungkan internet lalu tekan "Siapkan mode offline".</p></body>',
                { headers: { "Content-Type": "text/html; charset=utf-8" } },
              ),
          ),
        ),
    );
  }
});
