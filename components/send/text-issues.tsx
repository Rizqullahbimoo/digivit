import { CircleAlert, TriangleAlert } from "lucide-react";
import type { TextIssue } from "@/lib/domain/send-queue";

/** Daftar masalah teks pesan (F-WAQ-01/63): galat menghalangi kirim, peringatan hanya saran. */
export function TextIssues({ issues }: { issues: TextIssue[] }) {
  if (!issues.length) return null;
  return (
    <ul className="flex flex-col gap-1 text-caption" aria-live="polite">
      {issues.map((i) => (
        <li key={i.message} className={`flex items-start gap-1.5 ${i.level === "error" ? "text-danger-fg" : "text-warning-fg"}`}>
          {i.level === "error" ? <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" /> : <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />}
          {i.message}
        </li>
      ))}
    </ul>
  );
}
