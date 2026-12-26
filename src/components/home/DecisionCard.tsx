import { ArrowUpRight, ListChecks, SearchCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NextStep } from "@/components/decision/NextStep";
import { Initials } from "@/components/Initials";
import { Letter } from "@/components/inquiry/Letter";
import { formatDate, formatMoment } from "@/lib/clock";
import { sentenceWith } from "@/lib/excerpt";
import { stopsOf } from "@/lib/proof";
import type { Hit } from "@/lib/types";
import { OUTCOME_LABEL } from "@/lib/workflow";
import type { InquiryView } from "@/server/views";

/** The chosen inquiry: who wrote, what the check found, and the next step. */
export function DecisionCard({ inquiry }: { inquiry: InquiryView }) {
  const { id, stage, check, contactName, parties, receivedAt, source, text } = inquiry;
  const { title, note } = wordsFor(inquiry);
  const hit = stage === "waiting" ? check?.hits[0] : undefined;
  const other = hit?.partyName ?? parties.find(({ role }) => role === "adverse")?.name;
  return (
    <section className="tray choice" aria-label={contactName}>
      <header>
        <h2><SearchCheck /> Can we act?</h2>
        <Link href={`/inquiries/${id}`} aria-label="Open the inquiry"><ArrowUpRight /></Link>
      </header>
      <div className="tray-card">
        <div className="choice-person">
          <Initials name={contactName} />
          <p><b>{contactName}</b><small>{SOURCE[source]}, {formatMoment(receivedAt)}</small></p>
        </div>
        <Letter text={sentenceWith(other, text)} names={other ? [other] : []} activeName={hit ? hit.partyName : null} />
        <h3>{title}</h3>
        <p className="choice-note">{note}</p>
        {hit && <Trail hit={hit} />}
        <div className="choice-action">
          {stage === "unread" ? (
            <Link className="btn btn-primary" href={`/inquiries/${id}`}><ListChecks /> Pick out the names</Link>
          ) : (
            <NextStep inquiry={inquiry} returnTo={`/?id=${id}`} />
          )}
        </div>
      </div>
    </section>
  );
}

const SOURCE = { website: "Website", email: "Email", phone: "Phone call" };

/** From the name in the letter to the name on our matter. */
function Trail({ hit }: { hit: Hit }) {
  return (
    <ul className="trail">
      <li><b>{hit.partyName}</b><small>In the letter</small></li>
      {stopsOf(hit).map(({ nameId, pieces, reason }) => (
        <li key={nameId}><b>{pieces.map(({ text }) => text).join(" ")}</b><small>{reason}</small></li>
      ))}
    </ul>
  );
}

function wordsFor(inquiry: InquiryView): { title: string; note: ReactNode } {
  const { stage, contactEmail, check, decision, matterNumber } = inquiry;
  if (stage === "unread") return { title: "Names missing", note: "The names have to be picked out before we can check them." };
  if (stage === "unchecked") return { title: "Not checked yet", note: "These names have not been compared with our file." };
  if (stage === "waiting") {
    const [hit] = check!.hits;
    if (hit) return { title: "Possible conflict", note: hit.reading };
    return { title: "No match on file", note: `${check!.searched.names} names compared. An attorney still has to confirm.` };
  }
  const { decidedBy, decidedAt, reason, outcome } = decision!;
  const decided = `${OUTCOME_LABEL[outcome]} by ${decidedBy}, ${formatDate(decidedAt)}.`;
  if (matterNumber) return { title: "Now a client", note: <>{decided} <Link href={`/matters/${matterNumber}`}>Open matter {matterNumber}</Link></> };
  if (stage === "declined") return { title: "Declined", note: `${decided} ${reason ?? ""}` };
  return { title: "OK to call", note: <>{decided} {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}</> };
}
