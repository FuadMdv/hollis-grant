import { Briefcase, Building2, FileQuestionMark, Handshake } from "lucide-react";
import type { Area } from "@/lib/types";

const ICON = { employment: Briefcase, business: Handshake, real_estate: Building2 };

/** The area of law at a glance. A question mark until somebody has read the inquiry. */
export function AreaIcon({ area }: { area: Area | null }) {
  const Icon = area ? ICON[area] : FileQuestionMark;
  return <Icon aria-hidden="true" />;
}
