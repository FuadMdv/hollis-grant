import { ArrowDown, CircleCheck, CircleHelp, ListChecks, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NextStep } from "@/components/decision/NextStep";
import { formatDate } from "@/lib/clock";
import { stopsOf } from "@/lib/proof";
import type { Hit } from "@/lib/types";
import { OUTCOME_LABEL } from "@/lib/workflow";
import type { InquiryView } from "@/server/views";

/** Can we act for this person? The answer, what it rests on, and the button. */
export function DecisionPane({ inquiry }: { inquiry: InquiryView }) {
  const { id, stage, check } = inquiry;
  const { title, note, tone } = wordsFor(inquiry);
  const hit = stage === "waiting" ? check?.hits[0] : undefined;
  return (
    <section className="answer" aria-label="Can we act?">
      <header data-tone={tone}>
        {tone === "conflict" ? <ShieldAlert /> : tone === "clear" ? <CircleCheck /> : <CircleHelp />}
        <h2>{title}</h2>
        <p>{note}</p>
      </header>
      {hit && <Trail hit={hit} />}
      <div className="answer-action">
        {stage === "unread"
          ? <Link className="btn btn-primary" href={`/inquiries/${id}`}><ListChecks /> Pick out the names</Link>
          : <NextStep inquiry={inquiry} returnTo={`/?id=${id}`} />}
      </div>
    </section>
  );
}

/** From the name in the letter to the name on our matter. */
function Trail({ hit }: { hit: Hit }) {
  return (
    <ol className="trail">
      <li><small>In the letter</small><b>{hit.partyName}</b></li>
      {stopsOf(hit).map(({ nameId, pieces, reason }) => (
        <li key={nameId}><ArrowDown /><small>{reason}</small><b>{pieces.map(({ text }) => text).join(" ")}</b></li>
      ))}
      <li><ArrowDown /><small>On our file</small><Link href={`/matters/${hit.matter.number}`}>Matter {hit.matter.number}, {hit.matter.attorney}</Link></li>
    </ol>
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
  const { decidedBy, decidedAt, reason, outcome } = decision!;
  const decided = `${OUTCOME_LABEL[outcome]} by ${decidedBy}, ${formatDate(decidedAt)}.`;
  if (matterNumber) return { tone: "clear", title: "Now a client", note: <>{decided} <Link href={`/matters/${matterNumber}`}>Open matter {matterNumber}</Link></> };
  if (stage === "declined") return { tone: "open", title: "Declined", note: `${decided} ${reason ?? ""}` };
  return { tone: "clear", title: "OK to call", note: <>{decided} {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}</> };
}
