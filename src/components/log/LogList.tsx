import { formatMoment, formatSpan } from "@/lib/clock";
import type { Outcome } from "@/lib/types";
import type { LogRow } from "@/server/views";
import { Entry } from "../Mail";

export type LogBox = "all" | "waiting" | Outcome;

const DECIDED: Record<Outcome, string> = { clear: "Cleared", waive: "Waived", decline: "Declined" };

export function logLink(box: LogBox, entry?: string) {
  const search = new URLSearchParams({ ...(box !== "all" && { box }), ...(entry && { entry }) }).toString();
  return search ? `/log?${search}` : "/log";
}

/** The checks of one folder. The time runs from the check to the decision, or to now. */
export function LogList({ rows, box, chosenId }: { rows: LogRow[]; box: LogBox; chosenId: string | null }) {
  if (!rows.length) return <p className="quiet">No checks here.</p>;
  return (
    <ul>
      {rows.map(({ id, title, ranAt, minutesToDecide, possible, decision }) => {
        const [asks, other] = title.split(" v. ");
        const state = decision ? `${DECIDED[decision.outcome]} in ${formatSpan(minutesToDecide)}` : `${possible ? "Possible conflict" : "Not confirmed"}, waits ${formatSpan(minutesToDecide)}`;
        return <Entry key={id} href={logLink(box, id)} isOpen={id === chosenId} name={asks} side={formatMoment(ranAt)} line={other ? `Against ${other}` : "No other side"} state={state} isBad={!decision && possible > 0} />;
      })}
    </ul>
  );
}
