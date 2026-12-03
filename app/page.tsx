import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/** Halaman sementara selama pembangunan. Landing page dibangun di tahap berikutnya. */
export default function Home() {
  return (
    <main className="flex flex-1 items-center bg-ivory">
      <div className="container-app flex flex-col items-start gap-8 py-20">
        <Logo className="h-10" />
        <div className="flex max-w-2xl flex-col gap-4">
          <h1 className="text-h1 font-display text-navy-900">Setiap Undangan Punya Cerita. Setiap Kehadiran Punya Makna.</h1>
          <p className="text-body-lg text-fg-muted">
            Digivit sedang dibangun. Tahap 1: brand dan design system. Tahap 2: panel admin operasional (data DEMO).
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/admin">
              Buka Panel Admin
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/design-system">Buka Design System</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
