import { describe, expect, it } from "vitest";
import { ADAT_CULTURES, getCulture } from "@/templates/undangan/adat-nusantara/cultures";
import { MOTIFS } from "@/templates/undangan/adat-nusantara/motifs";
import { MUSIC_MAX_BYTES, sniffAudio, titleFromFileName, validateAudioUpload } from "./audio";
import { emptyOrderForm, templateChoice, validateStep, validateTemplateStep } from "./order-form";
import { getTemplate, palettesFor, resolvePalette } from "./templates";

const adat = getTemplate("adat-nusantara");

describe("Adat/Nusantara per budaya", () => {
  it("enam budaya, masing-masing punya motif dan minimal 2 palet sendiri", () => {
    expect(ADAT_CULTURES.map((c) => c.id)).toEqual(["jawa", "sunda", "minang", "aceh", "lampung", "batak"]);
    for (const c of ADAT_CULTURES) {
      expect(MOTIFS[c.id], c.id).toBeDefined();
      const own = palettesFor(adat, c.id);
      expect(own.length, c.id).toBeGreaterThanOrEqual(2);
      expect(own.every((p) => p.culture === c.id)).toBe(true);
    }
  });
  it("palet tidak dicampur: palet budaya lain diganti palet pertama budaya terpilih", () => {
    expect(resolvePalette(adat, "bawaan", "minang").id).toBe("minang-merah");
    expect(resolvePalette(adat, "minang-hitam", "minang").id).toBe("minang-hitam");
    expect(resolvePalette(adat, "minang-hitam", null).culture).toBe("jawa");
  });
  it("template lain tidak terpengaruh budaya", () => {
    const ec = getTemplate("elegant-classic");
    expect(palettesFor(ec, "batak")).toEqual(ec.palettes);
  });
  it("budaya tidak dikenal kembali ke Jawa", () => {
    expect(getCulture("tidak-ada").id).toBe("jawa");
  });
});

describe("form pemesanan: template, budaya, musik", () => {
  const base = { ...emptyOrderForm({ name: "", email: "", phone: "", institution: "" }), templateId: "elegant-classic" as const };
  it("pilihan musik wajib dijawab (pakai / tanpa)", () => {
    expect(validateTemplateStep(base)["music.wanted"]).toBeDefined();
    expect(validateTemplateStep({ ...base, music: { wanted: false, note: "" } })).toEqual({});
    expect(validateStep(3, { ...base, music: { wanted: true, note: "x".repeat(201) } })["music.note"]).toBeDefined();
  });
  it("Adat wajib memilih budaya", () => {
    const a = { ...base, templateId: "adat-nusantara" as const, music: { wanted: false, note: "" } };
    expect(validateTemplateStep(a).cultureId).toBeDefined();
    expect(validateTemplateStep({ ...a, cultureId: "batak" })).toEqual({});
  });
  it("disimpan ke pesanan: budaya hanya untuk Adat, catatan lagu hanya bila pakai musik", () => {
    expect(templateChoice({ templateId: "elegant-classic", cultureId: "batak", music: { wanted: false, note: "lagu" } })).toEqual({ requestedCultureId: null, musicRequest: { wanted: false, note: "" } });
    expect(templateChoice({ templateId: "adat-nusantara", cultureId: "aceh", music: { wanted: true, note: "  Bungong Jeumpa  " } })).toEqual({
      requestedCultureId: "aceh",
      musicRequest: { wanted: true, note: "Bungong Jeumpa" },
    });
  });
});

describe("file musik", () => {
  const bytes = (head: number[] | string, len = 64) => {
    const b = new Uint8Array(len);
    const h = typeof head === "string" ? [...head].map((c) => c.charCodeAt(0)) : head;
    b.set(h);
    return b;
  };
  it("mengenali MP3, M4A, OGG dari isi berkas", () => {
    expect(sniffAudio(bytes("ID3"))?.mime).toBe("audio/mpeg");
    expect(sniffAudio(bytes([0xff, 0xfb, 0x90]))?.mime).toBe("audio/mpeg");
    expect(sniffAudio(bytes([0, 0, 0, 0x20, ..."ftypM4A ".split("").map((c) => c.charCodeAt(0))]))?.mime).toBe("audio/mp4");
    expect(sniffAudio(bytes("OggS"))?.mime).toBe("audio/ogg");
  });
  it("menolak bukan audio, file kosong, dan file terlalu besar", () => {
    expect(validateAudioUpload(64, bytes("%PDF-1.7")).ok).toBe(false);
    expect(validateAudioUpload(0, new Uint8Array()).ok).toBe(false);
    expect(validateAudioUpload(MUSIC_MAX_BYTES + 1, bytes("ID3")).ok).toBe(false);
    expect(validateAudioUpload(1000, bytes("ID3")).ok).toBe(true);
  });
  it("judul dari nama file", () => {
    expect(titleFromFileName("lagu_pernikahan_final.mp3")).toBe("lagu pernikahan final");
    expect(titleFromFileName(".mp3")).toBe("Musik latar");
  });
});
