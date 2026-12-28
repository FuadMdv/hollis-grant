import { ArrowRight, CircleCheck, CircleHelp } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/clock";
import { OUTCOME_LABEL } from "@/lib/workflow";
import type { LogRow } from "@/server/views";
import { ConflictMap } from "../home/ConflictMap";
import { OpenHead } from "../Mail";

/** One check the way it lies in the ethics file: every name and every match. */
export function LogEntry({ row: { inquiryId, title, map, searched, ranBy, ranAt }, back }: { row: LogRow; back: string }) {
  return (
    <>
      <OpenHead title={title} note={`${inquiryId}, checked by ${ranBy} on ${formatDate(ranAt)}`} back={back} />
      <ConflictMap from={title.split(" v. ")[0]} rows={map} searched={searched} />
    </>
  );
}

/** Who decided and why, or the way to the decision. */
export function LogDecision({ row: { inquiryId, decision } }: { row: LogRow }) {
  return (
    <section className="answer" aria-label="Decision">
      {decision ? (
        <header>
          <h2><CircleCheck /> {OUTCOME_LABEL[decision.outcome]}</h2>
          <p>{decision.decidedBy}, {formatDate(decision.decidedAt)}. {decision.reason}{decision.consentFrom && ` Written consent from ${decision.consentFrom}.`}</p>
        </header>
      ) : (
        <header><h2><CircleHelp /> No decision yet</h2><p>An attorney decides on the inquiry itself.</p></header>
      )}
      <Link className={decision ? "btn" : "btn btn-primary"} href={`/inquiries/${inquiryId}`}>{decision ? "Read the inquiry" : "Open the inquiry"} <ArrowRight /></Link>
    </section>
  );
}
