/**
 * Pembatas laju sederhana (jendela geser) untuk endpoint publik: PIN usher, form walk-in
 * (PRD 9.x, F-FRM-05). DEMO: disimpan di memori proses; di produksi pindah ke penyimpanan
 * bersama (mis. tabel/Redis) agar berlaku di semua instance.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** true bila permintaan boleh lanjut (dan dicatat). */
  take(key: string, now = Date.now()) {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 5000) this.prune(now);
    return true;
  }

  /** Detik sampai boleh mencoba lagi. */
  retryAfter(key: string, now = Date.now()) {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length < this.limit) return 0;
    return Math.ceil((recent[0] + this.windowMs - now) / 1000);
  }

  /** Sisa permintaan dalam jendela saat ini. */
  remaining(key: string, now = Date.now()) {
    return Math.max(0, this.limit - (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs).length);
  }

  reset(key: string) {
    this.hits.delete(key);
  }

  private prune(now: number) {
    for (const [k, v] of this.hits) if (v.every((t) => now - t >= this.windowMs)) this.hits.delete(k);
  }
}
