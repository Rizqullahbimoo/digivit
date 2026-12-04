"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/ui/state";

export default function ClientError({ error, retry }: { error: unknown; retry: () => void }) {
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <ErrorState
        title="Halaman gagal dimuat"
        description="Terjadi kendala saat memuat data. Coba lagi; bila berulang, hubungi admin Digivit."
        retrying={retrying}
        onRetry={() => {
          setRetrying(true);
          retry();
          setTimeout(() => setRetrying(false), 1500);
        }}
      />
    </div>
  );
}
