import type { z } from "zod";
import type { TemplateId } from "@/lib/domain/types";
import * as adat from "./adat-nusantara/schema";
import * as elegant from "./elegant-classic/schema";
import * as floral from "./floral-rustic/schema";
import * as corporate from "./formal-corporate/schema";
import * as minimalist from "./modern-minimalist/schema";
import type { baseContentSchema, TemplateFields } from "./_shared/schema";

type TemplateRules = { schema: z.ZodType<z.output<typeof baseContentSchema>>; fields: TemplateFields };

/** Aturan isi per template (tanpa React, aman dipakai server action). */
export const TEMPLATE_SCHEMAS: Record<TemplateId, TemplateRules> = {
  "elegant-classic": elegant,
  "modern-minimalist": minimalist,
  "floral-rustic": floral,
  "formal-corporate": corporate,
  "adat-nusantara": adat,
};
