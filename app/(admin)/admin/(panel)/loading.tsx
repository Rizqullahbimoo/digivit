import { AdminPage } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/state";

export default function AdminLoading() {
  return (
    <AdminPage>
      <span className="sr-only" role="status">Memuat halaman…</span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-card" />
    </AdminPage>
  );
}
