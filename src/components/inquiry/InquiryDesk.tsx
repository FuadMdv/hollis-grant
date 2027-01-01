"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatDate, formatMoment, today } from "@/lib/clock";
import { mapOf } from "@/lib/conflict-map";
import { openQuestions, timeLimit } from "@/lib/intake";
import { AREA_LABEL, type FactKey } from "@/lib/types";
import { isFinished } from "@/lib/workflow";
import type { InquiryView } from "@/server/views";
import { ConflictMap } from "../home/ConflictMap";
import { DecisionPane } from "../home/DecisionPane";
import { Mail, OpenHead } from "../Mail";
import { Chain } from "./Chain";
import { FirstCall } from "./FirstCall";
import { Letter } from "./Letter";
import { Matches } from "./Matches";
import { NamesEditor } from "./NamesEditor";

const FACT_LABEL: Record<FactKey, string> = {
  agreement: "Agreement", agency_charge: "Agency complaint", contract: "Contract", amount: "Amount", property: "Property",
};

const SOURCE = { website: "website form", email: "email", phone: "phone call" };

/**
 * The letter on the left, and what it leads to on the right: every name, the way through our file, how the chosen match
 * was made, and the attorney's decision. Before the first check the right side holds the names to correct.
 */
export function InquiryDesk({ inquiry }: { inquiry: InquiryView }) {
  const { id, title, attorney, contactName, receivedAt, check, parties, stage, text, source, area, eventDate } = inquiry;
  const [isCorrecting, setCorrecting] = useState(false);
  const [chosenId, setChosenId] = useState<string | null>(null);
  /** While the names are corrected, the letter follows the row being edited. */
  const [draft, setDraft] = useState<{ names: string[]; activeName: string | null }>({ names: [], activeName: null });
  const names = parties.map(({ name }) => name);
  const isEditing = !check || isCorrecting;
  const hit = check?.hits.find((candidate) => candidate.id === chosenId) ?? check?.hits[0];

  return (
    <Mail
      onPhone="both"
      bar={
        <>
          <Link className="btn" href="/"><ArrowLeft /> All inquiries</Link>
          <p>{id}, {SOURCE[source]}, {formatMoment(receivedAt)}</p>
        </>
      }
      title={title}
      open={isEditing ? <NamesEditor inquiry={inquiry} onDraft={setDraft} onDone={check ? () => setCorrecting(false) : null} /> : (
        <>
          <OpenHead title="The names, traced through our file" back="/">
            {stage !== "opened" && <button className="btn" onClick={() => setCorrecting(true)}>Correct the names</button>}
          </OpenHead>
          <ConflictMap from={contactName} rows={mapOf(parties, check)} searched={check.searched} />
          {hit && (
            <div className="proof">
              <Matches hits={check.hits} chosenId={hit.id} onChoose={setChosenId} />
              <Chain key={hit.id} hit={hit} source={source} />
            </div>
          )}
          <DecisionPane inquiry={inquiry} returnTo={`/inquiries/${id}`} />
        </>
      )}
    >
      <div className="inquiry-letter">
        <p className="quiet">{attorney ? `For ${attorney}` : "No attorney yet"}</p>
        {isEditing ? <Letter text={text} {...draft} /> : <Letter text={text} names={names} activeName={hit?.partyName ?? null} />}
        <Reading inquiry={inquiry} />
      </div>
      {!isFinished(stage) && <FirstCall limit={timeLimit(area, eventDate, today())} questions={openQuestions(inquiry)} />}
    </Mail>
  );
}

/** What was taken from the letter besides the names. */
function Reading({ inquiry: { area, eventDate, facts, summary, contactEmail } }: { inquiry: InquiryView }) {
  return (
    <details className="reading">
      <summary>{summary ? "What AI read here" : "Details"}</summary>
      {summary && <p>{summary}</p>}
      <dl className="facts">
        {contactEmail && <div><dt>Email</dt><dd>{contactEmail}</dd></div>}
        {area && <div><dt>Practice area</dt><dd>{AREA_LABEL[area]}</dd></div>}
        {eventDate && <div><dt>Happened</dt><dd>{formatDate(eventDate)}</dd></div>}
        {facts.map(({ key, value }) => <div key={key}><dt>{FACT_LABEL[key]}</dt><dd>{value}</dd></div>)}
      </dl>
    </details>
  );
}
