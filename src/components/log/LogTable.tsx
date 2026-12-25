import { Check, CircleAlert, CircleHelp, FileSignature, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatMoment, formatSpan } from "@/lib/clock";
import type { Outcome } from "@/lib/types";
import type { LogRow } from "@/server/views";

const DECIDED: Record<Outcome, ReactNode> = {
  clear: <><Check /> Cleared</>,
  waive: <><FileSignature /> Waived</>,
  decline: <><X /> Declined</>,
};

/** Every check, the newest first. The time runs from the check to the decision, or to now. */
export function LogTable({ rows, chosenId }: { rows: LogRow[]; chosenId: string }) {
  return (
    <table className="table">
      <thead><tr><th>Checked</th><th>Inquiry</th><th>Time to decide</th><th>Decision</th></tr></thead>
      <tbody>
        {rows.map(({ id, ranAt, title, minutesToDecide, possible, decision }) => (
          <tr key={id} aria-selected={id === chosenId}>
            <td className="quiet">{formatMoment(ranAt)}</td>
            <td><Link href={`/log?entry=${id}`} scroll={false}>{title}</Link></td>
            <td className="quiet">{formatSpan(minutesToDecide)}</td>
            <td className={!decision && possible ? "conflict" : undefined}>
              {decision ? DECIDED[decision.outcome] : possible ? <><CircleAlert /> Possible conflict</> : <><CircleHelp /> Not confirmed</>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
