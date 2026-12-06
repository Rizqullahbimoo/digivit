import type { TemplateId } from "@/lib/domain/types";
import { fields as adat } from "./adat-nusantara/schema";
import { fields as elegant } from "./elegant-classic/schema";
import { fields as floral } from "./floral-rustic/schema";
import { fields as corporate } from "./formal-corporate/schema";
import { fields as modern } from "./modern-minimalist/schema";
import type { TemplateFields } from "./_shared/schema";

/** Field editor per template (aman untuk browser; skema validasi tetap di schemas.ts). */
export const TEMPLATE_FIELDS: Record<TemplateId, TemplateFields> = {
  "elegant-classic": elegant,
  "modern-minimalist": modern,
  "floral-rustic": floral,
  "formal-corporate": corporate,
  "adat-nusantara": adat,
};
