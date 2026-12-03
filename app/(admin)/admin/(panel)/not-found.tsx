import { SearchX } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function AdminNotFound() {
  return (
    <AdminPage>
      <EmptyState
        icon={<SearchX />}
        title="Data tidak ditemukan"
        description="Data mungkin sudah dihapus, atau tautan yang dibuka tidak lengkap."
        action={
          <Button asChild>
            <Link href="/admin">Kembali ke Dashboard</Link>
          </Button>
        }
      />
    </AdminPage>
  );
}
