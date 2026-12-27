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

/** Every check as a row, what waits for a decision first. The time runs from the check to the decision, or to now. */
export function LogCards({ rows, chosenId }: { rows: LogRow[]; chosenId: string }) {
  const groups = [
    { name: "Waits for a decision", rows: rows.filter((row) => !row.decision) },
    { name: "Decided", rows: rows.filter((row) => row.decision) },
  ].filter((group) => group.rows.length);
  return (
    <div className="checks">
      {groups.map((group) => (
        <section key={group.name}>
          <h2>{group.name}</h2>
          <ul>{group.rows.map((row) => <li key={row.id}><LogRowLink row={row} isChosen={row.id === chosenId} /></li>)}</ul>
        </section>
      ))}
    </div>
  );
}

function LogRowLink({ row: { id, ranAt, title, names, minutesToDecide, possible, decision }, isChosen }: { row: LogRow; isChosen: boolean }) {
  const [asks, other] = title.split(" v. ");
  // "Bright Water Holdings, Kestrel Row Properties, matter 2026-041" is known by its first name.
  const onFile = [...new Set(names.flatMap(({ matches }) => matches.map((match) => match.split(", ")[0])))];
  return (
    <Link className="check" href={`/log?entry=${id}`} scroll={false} aria-current={isChosen || undefined}>
      <span><b>{asks}</b><small>{other ? `v. ${other}` : "No other side"}</small></span>
      <span>{onFile[0] ?? "Nobody"}{onFile.length > 1 && ` and ${onFile.length - 1} more`}<small>on our files</small></span>
      <span className="check-state" data-conflict={(!decision && possible) || undefined}>
        <b>{decision ? DECIDED[decision.outcome] : possible ? <><CircleAlert /> Possible conflict</> : <><CircleHelp /> Not confirmed</>}</b>
        <small>{formatMoment(ranAt)}, {decision ? `decided in ${formatSpan(minutesToDecide)}` : `waits ${formatSpan(minutesToDecide)}`}</small>
      </span>
    </Link>
  );
}
