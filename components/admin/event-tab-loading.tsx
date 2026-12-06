import { AdminPage } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/state";

/**
 * Batas Suspense untuk isi tab acara: header & tab (layout) tetap tampil saat berpindah tab,
 * isi tab dimuat per request (cacheComponents mewajibkan batas ini untuk data per-request).
 */
export function EventTabLoading() {
  return (
    <AdminPage>
      <span className="sr-only" role="status">Memuat…</span>
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <Skeleton className="h-80 rounded-card" />
    </AdminPage>
  );
}
