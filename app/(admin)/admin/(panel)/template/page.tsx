import type { Metadata } from "next";
import { AdminPage, PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { listInvitationOverview } from "@/lib/data/repo";
import { TEMPLATE_CATEGORY_LABEL, TEMPLATES } from "@/lib/domain/templates";

export const metadata: Metadata = { title: "Template" };

export default async function TemplatesPage() {
  const overview = await listInvitationOverview();
  return (
    <AdminPage>
      <PageHeader title="Template Undangan" description="Lima template tetap. Klien hanya mengganti isi, foto, dan pilihan warna yang disediakan template." />
      <Banner tone="info" title="Tampilan template dibangun di Tahap 5">
        Halaman ini menampilkan katalog dan pemakaian. Pengelolaan varian tema (PRD A18/US-A16) termasuk tahap 3 PRD dan bersifat opsional.
      </Banner>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TEMPLATES.map((t) => {
          const used = overview.filter((o) => o.invitation?.templateId === t.id);
          const p = t.palettes[0];
          return (
            <li key={t.id}>
              <Card className="h-full overflow-hidden">
                <div aria-hidden className="flex h-36 flex-col items-center justify-center gap-2" style={{ background: p.primary, color: p.onPrimary }}>
                  <span className="text-caption uppercase tracking-[0.25em] opacity-80">{t.category === "formal" ? "Undangan" : "The Wedding of"}</span>
                  <span className="font-display text-h3">{t.name}</span>
                  <span className="h-px w-14" style={{ background: p.accent }} />
                </div>
                <CardHeader className="gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="navy">{TEMPLATE_CATEGORY_LABEL[t.category]}</Badge>
                    <Badge>{used.length} acara</Badge>
                  </div>
                  <CardTitle>{t.name}</CardTitle>
                  <CardDescription>{t.mood}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="text-body-sm text-fg-body">{t.description}</p>
                  {t.palettes.map((pal) => (
                    <div key={pal.id} className="flex items-center gap-3">
                      <span className="flex gap-1" aria-hidden>
                        {[pal.primary, pal.accent, pal.secondary, pal.background].map((c, i) => (
                          <span key={i} className="size-6 rounded-full border border-black/10" style={{ background: c }} />
                        ))}
                      </span>
                      <span className="text-caption text-fg-muted">Palet: {pal.name}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </AdminPage>
  );
}
