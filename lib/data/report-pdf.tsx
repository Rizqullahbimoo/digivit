import "server-only";
import { Circle, Document, Font, G, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { BRAND_COLORS, MARK, WORDMARK } from "@/components/brand/logo-paths";
import type { ExportRow } from "./excel";

/**
 * Laporan kehadiran PDF (prompt desain 8.8, PRD US-A07):
 * logo Digivit, nama acara, tanggal, ringkasan statistik, tabel kehadiran + jam check-in, footer.
 * Warna diambil dari BRAND_COLORS (sumber yang sama dengan logo).
 */

// Jangan memenggal kata Bahasa Indonesia dengan aturan hyphenation bahasa Inggris.
Font.registerHyphenationCallback((word) => [word]);

export const GRAY = { 50: "#F8FAFC", 200: "#E2E8F0", 600: "#475569", 900: "#0F172A" };

const s = StyleSheet.create({
  page: { paddingTop: 36, paddingBottom: 56, paddingHorizontal: 36, fontSize: 9, fontFamily: "Helvetica", color: GRAY[900] },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", borderBottomWidth: 2, borderBottomColor: BRAND_COLORS.gold, paddingBottom: 12, marginBottom: 14 },
  title: { fontSize: 16, fontFamily: "Helvetica-Bold", color: BRAND_COLORS.navy, marginBottom: 4 },
  muted: { color: GRAY[600] },
  stats: { flexDirection: "row", gap: 8, marginBottom: 14 },
  stat: { flexGrow: 1, flexBasis: 0, borderWidth: 1, borderColor: GRAY[200], borderRadius: 6, padding: 8 },
  statLabel: { fontSize: 7.5, color: GRAY[600], marginBottom: 3 },
  statValue: { fontSize: 14, fontFamily: "Helvetica-Bold", color: BRAND_COLORS.navy },
  th: { flexDirection: "row", backgroundColor: BRAND_COLORS.navy, color: BRAND_COLORS.white, fontFamily: "Helvetica-Bold", paddingVertical: 5 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: GRAY[200], paddingVertical: 4 },
  trAlt: { backgroundColor: GRAY[50] },
  cell: { paddingHorizontal: 4 },
  footer: { position: "absolute", left: 36, right: 36, bottom: 24, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: GRAY[600], borderTopWidth: 0.5, borderTopColor: GRAY[200], paddingTop: 6 },
});

const COLS: { key: keyof ExportRow | "no"; label: string; w: string }[] = [
  { key: "no", label: "No", w: "5%" },
  { key: "name", label: "Nama", w: "21%" },
  { key: "institution", label: "Instansi", w: "17%" },
  { key: "category", label: "Kategori", w: "10%" },
  { key: "source", label: "Sumber", w: "10%" },
  { key: "rsvp", label: "RSVP", w: "14%" },
  { key: "attendance", label: "Kehadiran", w: "12%" },
  { key: "checkedInAt", label: "Jam Hadir", w: "11%" },
];

export function LogoPdf() {
  const gap = 10;
  const markW = 48;
  return (
    <Svg width={150} height={30} viewBox={`0 0 ${markW + gap + WORDMARK.width * 1.4} 48`}>
      <Path d={MARK.d} stroke={BRAND_COLORS.navy} strokeWidth={MARK.strokeWidth} fill="none" />
      <Circle cx={MARK.dot.cx} cy={MARK.dot.cy} r={MARK.dot.r} fill={BRAND_COLORS.gold} />
      <G transform={`translate(${markW + gap}, 7) scale(1.4)`}>
        {WORDMARK.strokes.map((d) => (
          <Path key={d} d={d} stroke={BRAND_COLORS.navy} strokeWidth={WORDMARK.strokeWidth} fill="none" />
        ))}
        {WORDMARK.fills.map((d) => (
          <Path key={d} d={d} fill={BRAND_COLORS.navy} />
        ))}
      </G>
    </Svg>
  );
}

export type ReportMeta = {
  eventName: string;
  dateLabel: string;
  venue: string;
  clientName: string;
  filterLabel: string;
  generatedAt: string;
  stats: { invited: number; rsvpAttending: number; checkedIn: number; walkin: number; notArrived: number; attendanceRate: number };
};

function ReportDoc({ meta, rows }: { meta: ReportMeta; rows: ExportRow[] }) {
  const stats = [
    { label: "Tamu diundang", value: meta.stats.invited },
    { label: "RSVP hadir", value: meta.stats.rsvpAttending },
    { label: "Sudah hadir", value: meta.stats.checkedIn },
    { label: "Walk-in", value: meta.stats.walkin },
    { label: "Belum hadir", value: meta.stats.notArrived },
    { label: "Kehadiran", value: `${meta.stats.attendanceRate}%` },
  ];
  return (
    <Document title={`Laporan Kehadiran — ${meta.eventName}`} author="Digivit" creator="Digivit">
      <Page size="A4" style={s.page}>
        <View style={s.header} fixed>
          <View style={{ maxWidth: "65%" }}>
            <Text style={s.title}>{meta.eventName}</Text>
            <Text style={s.muted}>{meta.dateLabel}</Text>
            <Text style={s.muted}>{meta.venue}</Text>
            <Text style={s.muted}>Klien: {meta.clientName}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <LogoPdf />
            <Text style={[s.muted, { marginTop: 6 }]}>Laporan Kehadiran</Text>
          </View>
        </View>

        <View style={s.stats}>
          {stats.map((st) => (
            <View key={st.label} style={s.stat}>
              <Text style={s.statLabel}>{st.label}</Text>
              <Text style={s.statValue}>{st.value}</Text>
            </View>
          ))}
        </View>
        <Text style={[s.muted, { marginBottom: 6 }]}>
          Filter: {meta.filterLabel} · {rows.length} baris
        </Text>

        <View style={s.th} fixed>
          {COLS.map((c) => (
            <Text key={c.key} style={[s.cell, { width: c.w }]}>
              {c.label}
            </Text>
          ))}
        </View>
        {rows.length === 0 ? (
          <Text style={[s.muted, { padding: 8 }]}>Tidak ada tamu yang cocok dengan filter.</Text>
        ) : (
          rows.map((r, i) => (
            <View key={i} style={i % 2 ? [s.tr, s.trAlt] : s.tr} wrap={false}>
              {COLS.map((c) => (
                <Text key={c.key} style={[s.cell, { width: c.w }]}>
                  {c.key === "no" ? String(i + 1) : String(r[c.key] ?? "")}
                </Text>
              ))}
            </View>
          ))
        )}

        <View style={s.footer} fixed>
          <Text>Dibuat oleh Digivit · {meta.generatedAt} · Dokumen berisi data pribadi tamu, jangan disebarluaskan.</Text>
          <Text render={({ pageNumber, totalPages }) => `Hal. ${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export function renderReportPdf(meta: ReportMeta, rows: ExportRow[]) {
  return renderToBuffer(<ReportDoc meta={meta} rows={rows} />);
}
