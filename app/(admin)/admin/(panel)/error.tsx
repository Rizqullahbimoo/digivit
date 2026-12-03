"use client";

import { useEffect, useState } from "react";
import { AdminPage } from "@/components/admin/page-header";
import { ErrorState } from "@/components/ui/state";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    console.error(error);
  }, [error]);
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <AdminPage>
      <ErrorState
        kind={offline ? "offline" : "error"}
        title={offline ? "Koneksi terputus" : "Halaman gagal dimuat"}
        description={
          offline
            ? "Periksa koneksi internet, lalu coba lagi. Data yang sudah tersimpan tidak hilang."
            : "Terjadi kendala saat memuat data. Coba lagi; bila berulang, catat waktu kejadian dan hubungi pengembang."
        }
        retrying={retrying}
        onRetry={() => {
          setRetrying(true);
          retry();
          setTimeout(() => setRetrying(false), 1500);
        }}
      />
    </AdminPage>
  );
}
