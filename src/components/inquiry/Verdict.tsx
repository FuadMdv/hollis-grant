import { formatDate } from "@/lib/clock";
import type { Hit } from "@/lib/types";
import { OUTCOME_LABEL } from "@/lib/workflow";
import type { InquiryView } from "@/server/views";
import { NextStep } from "../decision/NextStep";

type VerdictProps = { inquiry: InquiryView; hit: Hit | undefined; onCorrect: (() => void) | null };

/** The end of the chain: what the match means, and what the attorney decides or has decided. */
export function Verdict({ inquiry, hit, onCorrect }: VerdictProps) {
  const { id, decision, matterNumber } = inquiry;
  return (
    <div className="verdict">
      <h2>{hit?.reading ?? "No name on file looks like these."}</h2>
      {decision && (
        <p>
          <b>{OUTCOME_LABEL[decision.outcome]}</b> by {decision.decidedBy}, {formatDate(decision.decidedAt)}. {decision.reason}
          {decision.consentFrom && ` Written consent from ${decision.consentFrom}.`}
          {matterNumber && ` Opened as matter ${matterNumber}.`}
        </p>
      )}
      <div className="verdict-actions">
        <NextStep inquiry={inquiry} returnTo={`/inquiries/${id}`} />
        {onCorrect && <button className="text-button" onClick={onCorrect}>Correct the names</button>}
      </div>
    </div>
  );
}
