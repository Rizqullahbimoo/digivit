import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ResetForm } from "@/components/client/auth-forms";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/state";
import { findValidReset } from "@/lib/data/client-portal";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Atur Kata Sandi Baru", referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: PageProps<"/klien/atur-sandi/[token]">) {
  await connection();
  const { token } = await params;
  const valid = token.length >= 20 && token.length <= 100 && (await readAs(SERVICE_READER, () => Boolean(findValidReset(token))));
  return (
    <>
      <h1 className="text-h2 text-fg">Atur kata sandi baru</h1>
      {valid ? (
        <>
          <p className="mb-6 mt-1 text-body-sm text-fg-muted">Setelah disimpan, sesi di perangkat lain otomatis berakhir.</p>
          <ResetForm token={token} />
        </>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          <Banner tone="warning" title="Link tidak berlaku">
            Link ini sudah dipakai atau lewat 30 menit. Minta link baru untuk melanjutkan.
          </Banner>
          <Button asChild fullWidth>
            <Link href="/klien/lupa-sandi">Minta Link Baru</Link>
          </Button>
        </div>
      )}
    </>
  );
}
