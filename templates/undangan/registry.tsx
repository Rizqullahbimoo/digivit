import type { ComponentType } from "react";
import type { TemplateId } from "@/lib/domain/types";
import { AdatNusantara } from "./adat-nusantara/template";
import { ElegantClassic } from "./elegant-classic/template";
import { FloralRustic } from "./floral-rustic/template";
import { FormalCorporate } from "./formal-corporate/template";
import { ModernMinimalist } from "./modern-minimalist/template";
import type { InvitationView } from "./_shared/view";

/** Komponen tampilan per template (id cocok dengan invitation_templates.id). */
export const TEMPLATE_COMPONENTS: Record<TemplateId, ComponentType<{ view: InvitationView }>> = {
  "elegant-classic": ElegantClassic,
  "modern-minimalist": ModernMinimalist,
  "floral-rustic": FloralRustic,
  "formal-corporate": FormalCorporate,
  "adat-nusantara": AdatNusantara,
};

export function TemplateView({ view }: { view: InvitationView }) {
  const C = TEMPLATE_COMPONENTS[view.templateId];
  return <C view={view} />;
}
