"use client";

import { useState } from "react";
import { formatDate, TODAY } from "@/lib/clock";
import { openQuestions, timeLimit } from "@/lib/intake";
import { AREA_LABEL, type FactKey } from "@/lib/types";
import { isFinished } from "@/lib/workflow";
import type { InquiryView } from "@/server/views";
import { Chain } from "./Chain";
import { CheckedNames } from "./CheckedNames";
import { FirstCall } from "./FirstCall";
import { Letter } from "./Letter";
import { NamesEditor } from "./NamesEditor";
import { Verdict } from "./Verdict";

const FACT_LABEL: Record<FactKey, string> = {
  agreement: "Agreement", agency_charge: "Agency complaint", contract: "Contract", amount: "Amount", property: "Property",
};

/**
 * The letter on the left, and what it leads to on the right: from a name in the text, through our file, to a matter and
 * the attorney's decision. Before the first check the right side holds the names to correct.
 */
export function InquiryDesk({ inquiry }: { inquiry: InquiryView }) {
  const { check, parties, stage, text, source, area, eventDate } = inquiry;
  const [isCorrecting, setCorrecting] = useState(false);
  const [chosenId, setChosenId] = useState<string | null>(null);
  /** While the names are corrected, the letter follows the row being edited. */
  const [draft, setDraft] = useState<{ names: string[]; activeName: string | null }>({ names: [], activeName: null });
  const names = parties.map(({ name }) => name);

  if (!check || isCorrecting) {
    return (
      <div className="card scene scene-names">
        <Letter text={text} {...draft} />
        <NamesEditor inquiry={inquiry} onDraft={setDraft} onDone={check ? () => setCorrecting(false) : null} />
      </div>
    );
  }

  const hit = check.hits.find(({ id }) => id === chosenId) ?? check.hits[0];
  return (
    <div className="desk">
      <div className="card scene" data-conflict={(hit && hit.concern !== "known") || undefined}>
        <article>
          <Letter text={text} names={names} activeName={hit?.partyName ?? null} />
          <Reading inquiry={inquiry} />
        </article>
        <section className="proof">
          {hit ? <Chain key={hit.id} hit={hit} source={source} /> : <Unmatched names={names} />}
          <Verdict inquiry={inquiry} hit={hit} onCorrect={stage === "opened" ? null : () => setCorrecting(true)} />
        </section>
      </div>
      {check.hits.length > 0 && <CheckedNames hits={check.hits} parties={parties} chosenId={hit.id} onChoose={setChosenId} />}
      {!isFinished(stage) && <FirstCall limit={timeLimit(area, eventDate, TODAY)} questions={openQuestions(inquiry)} />}
    </div>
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

function Unmatched({ names }: { names: string[] }) {
  return (
    <ul className="unmatched">
      {names.map((name) => <li key={name}><b>{name}</b><span>Not on file</span></li>)}
    </ul>
  );
}
