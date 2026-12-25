import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/clock";
import { OUTCOME_LABEL } from "@/lib/workflow";
import type { LogRow } from "@/server/views";

/** One check written out the way it would lie in the ethics file. */
export function LogEntry({ row }: { row: LogRow }) {
  const { inquiryId, title, names, searched, ranBy, ranAt, decision } = row;
  return (
    <article className="card record">
      <h2>{title}</h2>
      <ul>
        {names.map(({ name, matches }) => (
          <li key={name}>
            <b>{name}</b>
            {matches.length ? matches.map((match) => <p key={match}>{match}</p>) : <p>No match on file</p>}
          </li>
        ))}
      </ul>
      <footer>
        {decision ? (
          <>
            <h3>{OUTCOME_LABEL[decision.outcome]}</h3>
            {decision.reason && <p>{decision.reason}</p>}
            {decision.consentFrom && <p>Written consent from {decision.consentFrom}.</p>}
            <p className="record-signature">{decision.decidedBy}<span>{formatDate(decision.decidedAt)}</span></p>
            <Link href={`/inquiries/${inquiryId}`}>Read the inquiry</Link>
          </>
        ) : (
          <>
            <h3>No decision yet</h3>
            <Link className="btn btn-primary" href={`/inquiries/${inquiryId}`}>Open the inquiry<ArrowRight /></Link>
          </>
        )}
      </footer>
      <details>
        <summary>About this check</summary>
        <p>{inquiryId}. {ranBy} compared {searched.names} names in {searched.matters} matters on {formatDate(ranAt)}.</p>
      </details>
    </article>
  );
}
