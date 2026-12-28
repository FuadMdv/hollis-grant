import { CircleCheck, CircleHelp, ListChecks, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NextStep } from "@/components/decision/NextStep";
import { formatDate } from "@/lib/clock";
import { OUTCOME_LABEL } from "@/lib/workflow";
import type { InquiryView } from "@/server/views";

/** Can we act for this person? The answer, what it rests on, and the button. */
export function DecisionPane({ inquiry, returnTo }: { inquiry: InquiryView; returnTo: string }) {
  const { id, stage } = inquiry;
  const { title, note, tone } = wordsFor(inquiry);
  return (
    <section className="answer" aria-label="Can we act?">
      <header data-tone={tone}>
        <h2>{tone === "conflict" ? <ShieldAlert /> : tone === "clear" ? <CircleCheck /> : <CircleHelp />}{title}</h2>
        <p>{note}</p>
      </header>
      <div className="answer-action">
        {stage === "unread"
          ? <Link className="btn btn-primary" href={`/inquiries/${id}`}><ListChecks /> Pick out the names</Link>
          : <NextStep inquiry={inquiry} returnTo={returnTo} />}
      </div>
    </section>
  );
}

type Words = { title: string; note: ReactNode; tone: "conflict" | "clear" | "open" };

function wordsFor(inquiry: InquiryView): Words {
  const { stage, contactEmail, check, decision, matterNumber } = inquiry;
  if (stage === "unread") return { tone: "open", title: "Names missing", note: "The names have to be picked out before we can check them." };
  if (stage === "unchecked") return { tone: "open", title: "Not checked yet", note: "These names have not been compared with our file." };
  if (stage === "waiting") {
    const [hit] = check!.hits;
    if (hit) return { tone: "conflict", title: "Possible conflict", note: hit.reading };
    return { tone: "open", title: "No match on file", note: `${check!.searched.names} names compared. An attorney still has to confirm.` };
  }
  const { decidedBy, decidedAt, reason, outcome, consentFrom } = decision!;
  const consent = consentFrom ? ` Written consent from ${consentFrom}.` : "";
  const decided = `${OUTCOME_LABEL[outcome]} by ${decidedBy}, ${formatDate(decidedAt)}.${consent}`;
  if (matterNumber) return { tone: "clear", title: "Now a client", note: <>{decided} <Link href={`/matters/${matterNumber}`}>Open matter {matterNumber}</Link></> };
  if (stage === "declined") return { tone: "open", title: "Declined", note: `${decided} ${reason ?? ""}` };
  return { tone: "clear", title: "OK to call", note: <>{decided} {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}</> };
}
