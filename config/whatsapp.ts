/**
 * Teks pengiriman undangan WhatsApp (Tahap 4b, docs/Kebutuhan-Antrian-Kirim-WhatsApp.md).
 * SEMUA TEKS DI SINI DEMO/DRAF dan mudah diganti tanpa menyentuh logika:
 * - teks undangan bawaan pertama (F-WAQ-01, pertanyaan terbuka no. 4: siapa yang menyiapkan),
 * - teks pengingat bawaan, pemberitahuan awal (F-WAQ-61),
 * - imbauan anti-penipuan (6.1), panduan penautan (F-WAQ-34),
 * - klausul keamanan 7.4 (DRAF, menunggu tinjauan penasihat hukum).
 */

import type { NoticeOpening } from "@/lib/domain/types";

/** Kalimat penenang wajib di teks bawaan (F-WAQ-62). */
export const NO_APP_SENTENCE = "Undangan cukup dibuka lewat link di bawah, tanpa perlu mengunduh aplikasi apa pun.";

export const DEMO_MESSAGE_TEMPLATES: { id: string; title: string; body: string }[] = [
  {
    id: "wat_formal",
    title: "Formal",
    body: [
      "Yth. {sapaan} {nama_tamu},",
      "",
      "Dengan hormat, kami mengundang Anda untuk menghadiri {nama_acara} yang akan diselenggarakan pada:",
      "",
      "Tanggal: {tanggal}",
      "Waktu: {jam}",
      "Tempat: {lokasi}",
      "",
      NO_APP_SENTENCE,
      "{link_undangan}",
      "",
      "Mohon tunjukkan QR pada halaman tersebut kepada petugas penerima tamu saat tiba.",
      "",
      "Hormat kami,",
      "{nama_penyelenggara}",
    ].join("\n"),
  },
  {
    id: "wat_santai",
    title: "Santai",
    body: [
      "[[Halo|Hai]] {nama_tamu}!",
      "",
      "Kami mau mengundang kamu ke {nama_acara} hari {tanggal}, jam {jam}, di {lokasi}.",
      "",
      NO_APP_SENTENCE,
      "{link_undangan}",
      "",
      "Sampai ketemu ya! 🙏",
      "{nama_penyelenggara}",
    ].join("\n"),
  },
  {
    id: "wat_islami",
    title: "Islami",
    body: [
      "Assalamu'alaikum Warahmatullahi Wabarakatuh.",
      "",
      "[[Yth.|Kepada Yth.]] {sapaan} {nama_tamu},",
      "",
      "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir pada {nama_acara}:",
      "",
      "Hari/tanggal: {tanggal}",
      "Pukul: {jam}",
      "Tempat: {lokasi}",
      "",
      NO_APP_SENTENCE,
      "{link_undangan}",
      "",
      "Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.",
      "",
      "Wassalamu'alaikum Warahmatullahi Wabarakatuh.",
      "{nama_penyelenggara}",
    ].join("\n"),
  },
];

/** Teks jenis "pengingat" untuk kirim ulang (F-WAQ-19). */
export const DEFAULT_REMINDER_BODY = [
  "[[Halo|Selamat pagi|Salam]] {sapaan} {nama_tamu},",
  "",
  "Sekadar mengingatkan undangan {nama_acara} pada {tanggal}, pukul {jam}, di {lokasi}.",
  "",
  NO_APP_SENTENCE,
  "{link_undangan}",
  "",
  "Terima kasih.",
  "{nama_penyelenggara}",
].join("\n");

/**
 * F-WAQ-61: pesan pemberitahuan awal dari klien ke tamu/grup sebelum undangan dikirim.
 * Kalimat pembuka dipilih admin per acara (keputusan founder 2026-12-05): Netral (bawaan), Islami, Formal.
 */
export const NOTICE_OPENINGS: Record<NoticeOpening, { label: string; text: string }> = {
  neutral: { label: "Netral", text: "Kami mengundang Anda untuk hadir di acara kami." },
  islami: { label: "Islami", text: "Assalamu'alaikum. Insya Allah kami akan menyelenggarakan acara dan mengundang Bapak/Ibu/Saudara/i untuk hadir." },
  formal: { label: "Formal", text: "Dengan hormat, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir di acara kami." },
};
export const NOTICE_OPENING_ORDER: NoticeOpening[] = ["neutral", "islami", "formal"];

export const EARLY_NOTICE_BODY =
  "Dalam beberapa hari ke depan, undangan digital akan kami kirim lewat WhatsApp ini, berupa link ke halaman undangan, tanpa file yang perlu diunduh. Mohon tidak dihiraukan bila ada pesan undangan dari nomor lain yang meminta mengunduh file atau aplikasi.";

export function earlyNoticeText(opening: NoticeOpening) {
  return `${NOTICE_OPENINGS[opening].text} ${EARLY_NOTICE_BODY}`;
}

/** 6.1 Imbauan untuk klien (ditampilkan di C12 & C13, bisa disalin). */
export const ANTI_SCAM_ADVICE: { title: string; body: string }[] = [
  { title: "Beri tahu tamu lebih dulu", body: "Lewat status WhatsApp, grup keluarga/kantor, atau pesan pribadi, kabarkan bahwa undangan digital akan dikirim dari nomor Anda dalam beberapa hari ke depan." },
  { title: "Hanya kirim link ke halaman undangan", body: "Undangan Digivit cukup dibuka di browser. Jangan pernah mengirim file APK atau file lain yang harus dipasang." },
  { title: "Jangan meminta data atau pembayaran", body: "Pesan undangan hanya berisi salam, detail acara, dan link undangan pribadi." },
  { title: "Jawab bila tamu bertanya", body: "Bila tamu bertanya \"ini benar dari Anda?\", jawab langsung untuk menenangkan tamu." },
  { title: "Pakai gaya bahasa Anda sendiri", body: "Pilih teks bawaan yang cocok dan sunting seperlunya agar tidak terasa seperti pesan massal dari orang asing." },
];

export function antiScamAdviceText() {
  return ["Imbauan agar undangan digital tidak dikira penipuan:", ...ANTI_SCAM_ADVICE.map((a, i) => `${i + 1}. ${a.title}. ${a.body}`)].join("\n");
}

/** F-WAQ-34: panduan penautan & logout untuk dibagikan ke klien. */
export const LINKING_GUIDE_TEXT = [
  "Panduan menautkan WhatsApp untuk pengiriman undangan oleh tim Digivit:",
  "1. Pada jadwal yang disepakati, buka WhatsApp di HP Anda.",
  "2. Ketuk menu (⋮ di Android, Pengaturan di iPhone) > Perangkat Tertaut > Tautkan Perangkat.",
  "3. Pindai QR yang ditunjukkan tim Digivit (tatap muka atau lewat video call).",
  "4. Selama sesi, tim hanya membuka chat dengan tamu di daftar undangan Anda.",
  "5. Setelah selesai, tim logout. Pastikan di HP: Perangkat Tertaut > perangkat Digivit sudah tidak ada.",
  "6. Anda bisa memutus tautan kapan saja: Perangkat Tertaut > pilih perangkat > Keluar.",
  "Catatan: WhatsApp membatasi jumlah perangkat tertaut, dan perangkat bisa keluar otomatis bila HP utama lama tidak aktif.",
].join("\n");

/** 7.4 Klausul keamanan — DRAF, perlu ditinjau penasihat hukum (pertanyaan terbuka no. 6). */
export const WA_CLAUSE_IS_DRAFT = true;
export const WA_CLAUSE_TITLE = "Ketentuan pengiriman undangan WhatsApp";
export const WA_CLAUSE_POINTS: string[] = [
  "Saya memberi izin kepada tim Digivit untuk menautkan akun WhatsApp saya ke perangkat milik Digivit hanya untuk mengirim undangan acara kepada daftar tamu yang saya serahkan, selama sesi yang dijadwalkan.",
  "Saya berhak membagikan nomor tamu untuk keperluan undangan acara.",
  "Digivit tidak menyimpan kredensial WhatsApp saya dan tidak membaca, menyalin, atau menyimpan isi percakapan lain milik saya.",
  "Digivit tidak membalas pesan tamu atas nama saya tanpa izin tertulis.",
  "Digivit melakukan logout setelah setiap sesi dan meminta saya memastikannya di menu Perangkat Tertaut; saya dapat memutus tautan kapan saja.",
  "Digivit mengirim secara bertahap untuk mengurangi risiko, tetapi tidak menjamin akun WhatsApp saya bebas dari pembatasan oleh WhatsApp.",
  "Nomor tamu hanya dipakai untuk undangan acara ini, tidak untuk promosi Digivit, dan dihapus sesuai kebijakan retensi.",
  "Bila saya memilih mengirim sendiri, saya bertanggung jawab atas pengiriman dari HP saya; Digivit menyediakan daftar link dan panduan.",
];
