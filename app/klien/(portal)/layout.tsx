import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientShell, UserMenu } from "@/components/client/shell";
import { getClientSession } from "@/lib/client-session";

export const metadata: Metadata = {
  title: { default: "Portal Klien", template: "%s · Portal Klien Digivit" },
  robots: { index: false, follow: false },
};

export default function ClientPortalLayout({ children }: LayoutProps<"/klien">) {
  return (
    <ClientShell
      user={
        <Suspense fallback={<span className="size-11 rounded-full bg-gray-100" aria-hidden />}>
          <User />
        </Suspense>
      }
    >
      {children}
    </ClientShell>
  );
}

async function User() {
  const me = await getClientSession();
  return me ? <UserMenu name={me.name} email={me.email} /> : null;
}
