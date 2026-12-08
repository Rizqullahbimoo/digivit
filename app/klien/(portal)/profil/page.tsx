import type { Metadata } from "next";
import { ClientHeader, ClientPage } from "@/components/client/page";
import { PasswordForm, ProfileForm } from "@/components/client/profile-forms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { requireClient } from "@/lib/client-session";
import { getClient } from "@/lib/data/client-portal";
import { formatPhone } from "@/lib/domain/phone";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage({ searchParams }: PageProps<"/klien/profil">) {
  const me = await requireClient("/klien/profil");
  const c = (await readAs(SERVICE_READER, () => getClient(me.id)))!;
  const completePhone = (await searchParams).lengkapi === "1" && !c.phone;
  return (
    <ClientPage narrow>
      <ClientHeader title="Profil" description="Data pemesan dan keamanan akun." />
      {completePhone ? (
        <Banner tone="info" title="Lengkapi No. HP Anda">
          Akun Anda sudah dibuat dengan Google. Isi No. HP (WhatsApp) agar tim Digivit bisa menghubungi Anda tentang pesanan.
        </Banner>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Data pemesan</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm initial={{ name: c.name, email: c.email, phone: c.phone ? formatPhone(c.phone) : "", institution: c.institution ?? "" }} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Kata sandi</CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
    </ClientPage>
  );
}
