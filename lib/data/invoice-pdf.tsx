import "server-only";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { BRAND_COLORS } from "@/components/brand/logo-paths";
import { formatPhone } from "@/lib/domain/phone";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { db } from "./mock-db";
import { getPublicVendorSettings } from "./vendor-store";
import { GRAY, LogoPdf } from "./report-pdf";
import { readAs, SERVICE_READER } from "./unit";

/**
 * Invoice DP / pelunasan (skill invoice-pdf, PRD 4.4). Isi dibaca dari invoice yang sudah
 * terbit (tidak diubah) + snapshot paket pesanan. Format nomor INV/DGV/YYYY/MM/NNNN disetujui
 * founder (2026-12-05): unik & berurutan; bila brand berganti, cukup ganti "DGV". NPWP opsional.
 * DEMO: dibuat saat diunduh. Produksi: disimpan di bucket privat, diakses via signed URL.
 */

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: GRAY[900] },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", borderBottomWidth: 2, borderBottomColor: BRAND_COLORS.gold, paddingBottom: 14, marginBottom: 18 },
  title: { fontSize: 20, fontFamily: "Helvetica-Bold", color: BRAND_COLORS.navy, textAlign: "right" },
  muted: { color: GRAY[600] },
  bold: { fontFamily: "Helvetica-Bold" },
  row: { flexDirection: "row", gap: 24, marginBottom: 18 },
  col: { flexGrow: 1, flexBasis: 0 },
  label: { fontSize: 8, color: GRAY[600], marginBottom: 3, textTransform: "uppercase", letterSpacing: 0.8 },
  th: { flexDirection: "row", backgroundColor: BRAND_COLORS.navy, color: BRAND_COLORS.white, fontFamily: "Helvetica-Bold", padding: 6 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: GRAY[200], padding: 6 },
  total: { flexDirection: "row", justifyContent: "space-between", padding: 8, marginTop: 6, backgroundColor: GRAY[50], borderRadius: 4 },
  stamp: { alignSelf: "flex-start", borderWidth: 1.5, borderRadius: 4, paddingVertical: 4, paddingHorizontal: 10, fontFamily: "Helvetica-Bold", fontSize: 11, marginTop: 4 },
  footer: { position: "absolute", left: 40, right: 40, bottom: 28, fontSize: 8, color: GRAY[600], borderTopWidth: 0.5, borderTopColor: GRAY[200], paddingTop: 6 },
});

const STATUS = { unpaid: { label: "BELUM DIBAYAR", color: "#B45309" }, paid: { label: "LUNAS", color: "#15803D" }, void: { label: "DIBATALKAN (VOID)", color: GRAY[600] } } as const;

/** Dibaca server; pemanggil memeriksa akses (admin, atau klien pemilik lewat orderClientId). */
export async function renderInvoicePdf(invoiceId: string) {
  const found = await readAs(SERVICE_READER, () => {
    const d = db();
    const inv = d.invoices.find((i) => i.id === invoiceId);
    if (!inv) return null;
    const order = d.orders.find((o) => o.id === inv.orderId)!;
    const client = d.clients.find((c) => c.id === order.clientId)!;
    return structuredClone({ inv, order, client });
  });
  if (!found) return null;
  const { inv, order, client } = found;
  const vendor = await getPublicVendorSettings();
  const tz = order.eventDetails.timezone;
  const date = (iso: string) => formatDate(new Date(iso), tz);
  const st = STATUS[inv.status];
  const typeLabel = inv.type === "dp" ? "Uang muka (DP) 50%" : "Pelunasan 50%";
  const doc = (
    <Document title={`Invoice ${inv.invoiceNumber}`} author="Digivit">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <LogoPdf />
            <Text style={[s.muted, { marginTop: 6 }]}>{vendor.vendorName}</Text>
            {vendor.vendorAddress ? <Text style={s.muted}>{vendor.vendorAddress}</Text> : null}
            <Text style={s.muted}>WhatsApp {formatPhone(vendor.contactWhatsapp)}</Text>
            {vendor.vendorNpwp ? <Text style={s.muted}>NPWP {vendor.vendorNpwp}</Text> : null}
          </View>
          <View>
            <Text style={s.title}>INVOICE</Text>
            <Text style={{ textAlign: "right", marginTop: 4 }}>{inv.invoiceNumber}</Text>
            <Text style={[s.muted, { textAlign: "right" }]}>Terbit {date(inv.issuedAt)}</Text>
          </View>
        </View>

        <View style={s.row}>
          <View style={s.col}>
            <Text style={s.label}>Ditagihkan kepada</Text>
            <Text style={s.bold}>{client.name}</Text>
            {client.institution ? <Text>{client.institution}</Text> : null}
            <Text style={s.muted}>{client.email}</Text>
            <Text style={s.muted}>{formatPhone(client.phone)}</Text>
          </View>
          <View style={s.col}>
            <Text style={s.label}>Pesanan</Text>
            <Text style={s.bold}>{order.orderNumber}</Text>
            <Text>{order.eventDetails.name}</Text>
            <Text style={s.muted}>
              {date(order.eventDetails.startsAt)}, {formatTime(new Date(order.eventDetails.startsAt), tz)}
            </Text>
          </View>
          <View style={s.col}>
            <Text style={s.label}>Jatuh tempo</Text>
            <Text style={s.bold}>{date(inv.dueAt)}</Text>
            <Text style={s.muted}>{formatTime(new Date(inv.dueAt), tz)}</Text>
            <Text style={[s.stamp, { color: st.color, borderColor: st.color }]}>{st.label}</Text>
            {inv.paidAt ? <Text style={[s.muted, { marginTop: 4 }]}>Dibayar {date(inv.paidAt)}</Text> : null}
            {inv.paidAt ? <Text style={s.muted}>{formatTime(new Date(inv.paidAt), tz)}</Text> : null}
          </View>
        </View>

        <View style={s.th}>
          <Text style={{ width: "60%" }}>Rincian</Text>
          <Text style={{ width: "40%", textAlign: "right" }}>Jumlah</Text>
        </View>
        <View style={s.tr}>
          <View style={{ width: "60%" }}>
            <Text style={s.bold}>{order.packageSnapshot.name}</Text>
            <Text style={s.muted}>Kuota {order.packageSnapshot.maxInvites} undangan. {order.packageSnapshot.features.join(", ")}</Text>
          </View>
          <Text style={{ width: "40%", textAlign: "right" }}>{formatRupiah(order.totalAmount)}</Text>
        </View>
        <View style={s.tr}>
          <Text style={{ width: "60%" }}>{typeLabel} dari total paket</Text>
          <Text style={{ width: "40%", textAlign: "right" }}>{formatRupiah(inv.amount)}</Text>
        </View>
        <View style={s.total}>
          <Text style={s.bold}>Total tagihan invoice ini</Text>
          <Text style={[s.bold, { color: BRAND_COLORS.navy, fontSize: 12 }]}>{formatRupiah(inv.amount)}</Text>
        </View>

        <View style={{ marginTop: 20, gap: 4 }}>
          {inv.type === "dp" ? <Text style={s.muted}>DP tidak dapat dikembalikan bila pesanan dibatalkan oleh klien.</Text> : null}
          {inv.type === "settlement" ? <Text style={s.muted}>Pelunasan jatuh tempo H-1 acara dengan batas akhir H+1. Laporan kehadiran dibuka setelah lunas.</Text> : null}
          <Text style={s.muted}>Pembayaran melalui payment gateway atau QRIS {vendor.qrisMerchantName} di portal klien Digivit.</Text>
        </View>

        <Text style={s.footer} fixed>
          Invoice ini diterbitkan oleh sistem Digivit dan sah tanpa tanda tangan. Data DEMO.
        </Text>
      </Page>
    </Document>
  );
  return { buffer: await renderToBuffer(doc), number: inv.invoiceNumber, orderClientId: order.clientId };
}
