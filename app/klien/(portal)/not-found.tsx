import { SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        icon={<SearchX />}
        title="Halaman tidak ditemukan"
        description="Pesanan ini tidak ada atau bukan milik akun Anda."
        action={
          <Button asChild>
            <Link href="/klien">Kembali ke Beranda</Link>
          </Button>
        }
      />
    </div>
  );
}
