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

/** So many decided checks show at first. */
const FIRST_DECIDED = 4;

/** Every check as a row, what waits for a decision first. The time runs from the check to the decision, or to now. */
export function LogCards({ rows, chosenId }: { rows: LogRow[]; chosenId: string }) {
  const waiting = rows.filter((row) => !row.decision);
  const decided = rows.filter((row) => row.decision);
  const older = decided.slice(FIRST_DECIDED);
  const list = (shown: LogRow[]) => <ul>{shown.map((row) => <li key={row.id}><LogRowLink row={row} isChosen={row.id === chosenId} /></li>)}</ul>;
  return (
    <div className="checks">
      {waiting.length > 0 && <section><h2>Waits for a decision</h2>{list(waiting)}</section>}
      {decided.length > 0 && (
        <section>
          <h2>Decided</h2>
          {list(decided.slice(0, FIRST_DECIDED))}
          {older.length > 0 && <details open={older.some(({ id }) => id === chosenId)}><summary>Show {older.length} older</summary>{list(older)}</details>}
        </section>
      )}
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
