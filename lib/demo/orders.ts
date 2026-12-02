/**
 * DATA DEMO — fiktif, hanya untuk halaman /design-system.
 * Nama, acara, dan nominal tidak mewakili klien atau harga sungguhan.
 */
import type { OrderStatus, PaymentStatus } from "@/lib/status";

export type DemoOrder = {
  id: string;
  orderNumber: string;
  client: string;
  event: string;
  eventDate: string; // ISO UTC
  packageName: string;
  total: number;
  payment: PaymentStatus;
  status: OrderStatus;
};

export const DEMO_ORDERS: DemoOrder[] = [
  { id: "1", orderNumber: "DGV-2612-0001", client: "Contoh Klien 1", event: "Pernikahan Demo A & B", eventDate: "2026-12-19T03:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "processing" },
  { id: "2", orderNumber: "DGV-2612-0002", client: "Contoh Klien 2", event: "Seminar Demo Nasional", eventDate: "2026-12-12T01:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "unpaid", status: "awaiting_dp" },
  { id: "3", orderNumber: "DGV-2612-0003", client: "Contoh Klien 3", event: "Gala Dinner Demo", eventDate: "2027-01-08T12:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "awaiting_client_approval" },
  { id: "4", orderNumber: "DGV-2612-0004", client: "Contoh Klien 4", event: "Peresmian Kantor Demo", eventDate: "2026-12-05T02:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "awaiting_verification" },
  { id: "5", orderNumber: "DGV-2611-0012", client: "Contoh Klien 5", event: "Pernikahan Demo C & D", eventDate: "2026-11-28T04:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "results_held" },
  { id: "6", orderNumber: "DGV-2611-0009", client: "Contoh Klien 6", event: "Rapat Tahunan Demo", eventDate: "2026-11-20T02:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "paid", status: "completed" },
  { id: "7", orderNumber: "DGV-2612-0005", client: "Contoh Klien 7", event: "Syukuran Demo", eventDate: "2027-02-14T05:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "unpaid", status: "draft" },
  { id: "8", orderNumber: "DGV-2612-0006", client: "Contoh Klien 8", event: "Pernikahan Demo E & F", eventDate: "2027-01-23T03:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "ready_to_send" },
  { id: "9", orderNumber: "DGV-2612-0007", client: "Contoh Klien 9", event: "Workshop Demo", eventDate: "2026-12-30T02:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "unpaid", status: "needs_revision" },
  { id: "10", orderNumber: "DGV-2611-0004", client: "Contoh Klien 10", event: "Reuni Demo", eventDate: "2026-11-15T09:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "unpaid", status: "cancelled" },
  { id: "11", orderNumber: "DGV-2612-0008", client: "Contoh Klien 11", event: "Launching Produk Demo", eventDate: "2026-12-10T07:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "sent" },
  { id: "12", orderNumber: "DGV-2612-0009", client: "Contoh Klien 12", event: "Wisuda Demo", eventDate: "2026-12-02T01:00:00Z", packageName: "Paket Contoh A", total: 5_000_000, payment: "dp", status: "ongoing" },
];
