import type { InvitationContent, TemplateId } from "@/lib/domain/types";
import type { BuildInput } from "@/templates/undangan/_shared/build";

/**
 * DATA DEMO untuk halaman contoh template (/contoh/[template]) dan katalog. Fiktif; foto
 * abstrak berlabel "FOTO DEMO" dari public/demo/foto. QR berlabel CONTOH.
 */
const H = 3600_000;
const D = 24 * H;

export function demoBuildInput(templateId: TemplateId, now = new Date(), cultureId: string | null = null): Omit<BuildInput, "qr"> {
  const corporate = templateId === "formal-corporate";
  const start = new Date(now.getTime() + 24 * D);
  start.setUTCHours(2, 0, 0, 0); // 09.00 WIB
  const at = (h: number) => new Date(start.getTime() + h * H).toISOString();
  const content: InvitationContent = corporate
    ? {
        title: "Undangan",
        hosts: "Peluncuran Program Digital 2027",
        greeting: "Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri peluncuran program transformasi digital perusahaan.",
        paletteId: "bawaan",
        sessions: [
          { id: "a1", name: "Registrasi & coffee morning", startsAt: at(0), place: "Lobi Utama" },
          { id: "a2", name: "Pembukaan & sambutan direksi", startsAt: at(1), place: "Grand Ballroom" },
          { id: "a3", name: "Peluncuran program", startsAt: at(1.5), place: "Grand Ballroom" },
          { id: "a4", name: "Ramah tamah", startsAt: at(3), place: "Foyer" },
        ],
        extraInfo: "Dress code: batik atau formal.\nParkir tersedia di basement B1–B3.",
        couple: [],
        coverPhotoId: "sampul-gedung",
        galleryPhotoIds: ["galeri-5", "galeri-2", "galeri-1"],
        logoPhotoId: null,
        musicId: null,
        cultureId: null,
      }
    : {
        title: "The Wedding of",
        hosts: "Anisa & Bima",
        greeting: "Dengan memohon rahmat Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami.",
        paletteId: "bawaan",
        sessions: [
          { id: "s1", name: "Akad", startsAt: at(0), place: "Masjid Contoh" },
          { id: "s2", name: "Resepsi", startsAt: at(3), place: "Gedung Serbaguna Contoh" },
        ],
        extraInfo: "Dress code: batik atau formal.",
        couple: [
          { name: "Anisa Pratiwi", detail: "Putri dari Bpk. Sutrisno & Ibu Wahyuni" },
          { name: "Bima Saputra", detail: "Putra dari Bpk. Hartono & Ibu Ratna" },
        ],
        coverPhotoId: templateId === "floral-rustic" ? "sampul-taman" : "sampul-hangat",
        galleryPhotoIds: templateId === "floral-rustic" ? ["galeri-3", "galeri-6", "galeri-1", "galeri-2"] : ["galeri-1", "galeri-2", "galeri-4", "galeri-3"],
        logoPhotoId: null,
        musicId: "demo-lembut",
        cultureId: templateId === "adat-nusantara" ? (cultureId ?? "jawa") : null,
      };
  return {
    mode: "preview",
    templateId,
    content,
    event: {
      name: corporate ? "Peluncuran Program Digital 2027 (DEMO)" : "Pernikahan Anisa & Bima (DEMO)",
      clientName: corporate ? "PT Contoh Digital Nusantara (DEMO)" : "Keluarga Pratama (DEMO)",
      type: corporate ? "formal" : "wedding",
      timezone: "Asia/Jakarta",
      venueName: corporate ? "Hotel Contoh Convention" : "Gedung Serbaguna Contoh",
      venueAddress: corporate ? "Jl. Sudirman Kav. 5, Jakarta" : "Jl. Contoh Raya No. 1, Jakarta Selatan",
      mapUrl: "https://maps.google.com/?q=Monas+Jakarta",
      startsAt: at(0),
    },
    rsvpDeadline: new Date(start.getTime() - 3 * D).toISOString(),
    photoUrl: (id) => `/demo/foto/${id}.webp`,
    guest: { name: "Bapak/Ibu Contoh Tamu", code: "contoh", maxCompanions: 2 },
    rsvp: null,
    now,
  };
}
