import { redirect } from "next/navigation";

/** Broadcast API ditunda (BACKLOG); pengiriman undangan sekarang lewat Antrian Kirim (Tahap 4b). */
export default function BroadcastIndexRedirect() {
  redirect("/admin/antrian");
}
