import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/page-header";
import { ReportExporter } from "@/components/admin/report-exporter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { buildGuestRows, getEventBundle } from "@/lib/data/repo";
import { CATEGORY_TONE } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "Laporan Acara" };

export default async function EventReportPage({ params }: PageProps<"/admin/acara/[id]/laporan">) {
  const { id } = await params;
  const b = await getEventBundle(id);
  if (!b) notFound();
  const s = b.stats;
  const rows = buildGuestRows(b);
  const byCategory = [...b.categories.map((c) => ({ id: c.id, name: c.name, color: c.color })), { id: null, name: "Tanpa kategori", color: "neutral" as const }]
    .map((c) => {
      const gs = rows.filter((g) => g.source === "invited" && g.categoryId === c.id);
      return { ...c, invited: gs.length, present: gs.filter((g) => g.checkedInAt).length, rsvp: gs.filter((g) => g.rsvpStatus === "attending").length };
    })
    .filter((c) => c.invited > 0);
  const responded = s.rsvpAttending + s.rsvpNotAttending;

  return (
    <AdminPage>
      <div>
        <h2 className="text-h3 text-fg">Laporan Kehadiran</h2>
        <p className="text-body-sm text-fg-muted">Ringkasan dan ekspor untuk diserahkan ke klien. Angka hanya dari check-in yang sah.</p>
      </div>
      {b.order?.resultsLocked ? (
        <Banner tone="warning" title="Hasil ditahan untuk klien">
          Pesanan belum lunas. Admin tetap bisa mengekspor; klien baru bisa melihat dan mengunduh setelah pelunasan terverifikasi.
        </Banner>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Jumlah tamu (undangan)" value={s.invited} />
        <StatCard label="RSVP masuk" value={responded} supporting={`${s.rsvpAttending} hadir · ${s.rsvpNotAttending} tidak · ${s.rsvpPending} belum`} />
        <StatCard label="Jumlah hadir" value={s.checkedIn} supporting="Tamu undangan yang check-in" />
        <StatCard label="Walk-in" value={s.walkin} />
        <StatCard label="Belum hadir" value={s.notArrived} />
        <StatCard label="Persentase kehadiran" value={`${s.attendanceRate}%`} supporting="Hadir ÷ tamu undangan" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Ekspor</CardTitle>
            <CardDescription>File mengikuti filter di bawah. PDF berisi logo, kop acara, ringkasan, dan tabel kehadiran.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportExporter eventId={b.event.id} categories={b.categories} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Per Kategori</CardTitle>
          </CardHeader>
          <CardContent>
            {byCategory.length === 0 ? (
              <p className="text-body-sm text-fg-muted">Belum ada tamu undangan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-body-sm">
                  <caption className="sr-only">Kehadiran per kategori</caption>
                  <thead className="text-caption text-fg-muted">
                    <tr className="border-b border-border">
                      <th scope="col" className="py-2 pr-3 font-semibold">Kategori</th>
                      <th scope="col" className="py-2 pr-3 text-right font-semibold">Diundang</th>
                      <th scope="col" className="py-2 pr-3 text-right font-semibold">RSVP hadir</th>
                      <th scope="col" className="py-2 text-right font-semibold">Hadir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {byCategory.map((c) => (
                      <tr key={c.id ?? "none"}>
                        <td className="py-2.5 pr-3"><Badge tone={CATEGORY_TONE[c.color]}>{c.name}</Badge></td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{c.invited}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{c.rsvp}</td>
                        <td className="py-2.5 text-right tabular-nums">
                          {c.present} <span className="text-caption text-fg-muted">({c.invited ? Math.round((c.present / c.invited) * 100) : 0}%)</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
