"use client";

import { Plus, TextSearch } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AcceptedReading } from "@/ai/reading";
import { AREA_LABEL, AREAS, type Area, type Fact, type Party } from "@/lib/types";
import type { InquiryView } from "@/server/views";
import { DateInput } from "../DateInput";
import { send, useAction } from "../useAction";
import { PartyRow } from "./PartyRow";

type Draft = { area: Area | null; eventDate: string | null; parties: Party[]; facts: Fact[]; summary: string | null };

type NamesEditorProps = {
  inquiry: InquiryView;
  /** Tells the letter which names to mark, and which one is being edited. */
  onDraft: (draft: { names: string[]; activeName: string | null }) => void;
  /** Goes back to the check. Null while there is no check yet. */
  onDone: (() => void) | null;
};

/** The names to compare with our file. The AI can fill the list in; a person corrects and saves it. */
export function NamesEditor({ inquiry, onDraft, onDone }: NamesEditorProps) {
  const { id, contactName, area, eventDate, parties, facts, summary, reader, stage, source } = inquiry;
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  const [draft, setDraft] = useState<Draft>({
    area, eventDate, facts, summary,
    parties: parties.length ? parties : [{ id: "contact", name: contactName, kind: "person", role: "prospect" }],
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  /** What the AI had to leave out. Null until it has read the text. */
  const [leftOut, setLeftOut] = useState<string[] | null>(null);
  const [added, setAdded] = useState(0);

  const activeName = draft.parties.find((party) => party.id === activeId)?.name ?? null;
  useEffect(() => onDraft({ names: draft.parties.map(({ name }) => name), activeName }), [onDraft, draft.parties, activeName]);

  const change = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }));
  const changeParty = (partyId: string, changes: Partial<Party>) =>
    change({ parties: draft.parties.map((party) => (party.id === partyId ? { ...party, ...changes } : party)) });

  function addParty() {
    setAdded(added + 1);
    change({ parties: [...draft.parties, { id: `added-${added}`, name: "", kind: "person", role: "adverse" }] });
  }

  const readText = () =>
    run(async () => {
      const { leftOut: refused, ...reading } = await send<AcceptedReading>("POST", `/api/inquiries/${id}/reading`);
      setDraft(reading);
      setLeftOut(refused);
    });

  const saveAndCheck = () =>
    run(async () => {
      const named = draft.parties.filter((party) => party.name.trim());
      await send("PUT", `/api/inquiries/${id}/parties`, { ...draft, parties: named.map(({ name, kind, role }) => ({ name, kind, role })) });
      await send("POST", `/api/inquiries/${id}/check`);
      router.refresh();
      onDone?.();
    });

  const canRead = reader !== "none" && source !== "website";
  /** An unread text is read first. After that, comparing the names is the next step. */
  const isUnread = stage === "unread" && canRead && !leftOut;

  return (
    <form className="names-editor" onSubmit={(event) => { event.preventDefault(); saveAndCheck(); }}>
      <header>
        <h2>{isUnread ? "Who is in this note?" : "Are these the right names?"}</h2>
        {canRead && !leftOut && (
          <button type="button" className={isUnread ? "btn btn-primary" : "btn"} disabled={isBusy} onClick={readText}>
            <TextSearch /> Read the text
          </button>
        )}
      </header>
      {leftOut && <p className="quiet">{reader === "saved" ? "Read by AI, a saved example answer." : "Read by AI."}</p>}
      {leftOut?.map((line) => <p className="bad" key={line}>{line}</p>)}

      <div>
        {draft.parties.map((party) => (
          <PartyRow
            key={party.id}
            party={party}
            onChange={(changes) => changeParty(party.id, changes)}
            onRemove={() => change({ parties: draft.parties.filter((other) => other !== party) })}
            onActive={(isActive) => setActiveId(isActive ? party.id : null)}
          />
        ))}
        <button type="button" className="btn" onClick={addParty}><Plus /> Add a name</button>
      </div>

      <div className="pair">
        <label className="field"><span>Practice area</span>
          <select required value={draft.area ?? ""} onChange={(e) => change({ area: (e.target.value || null) as Area | null })}>
            <option value="" disabled>Choose</option>
            {AREAS.map((value) => <option key={value} value={value}>{AREA_LABEL[value]}</option>)}
          </select>
        </label>
        <label className="field"><span>When it happened</span>
          {/* A new answer from the AI gives the field a fresh start. */}
          <DateInput key={leftOut ? "read" : "typed"} value={draft.eventDate} onChange={(date) => change({ eventDate: date })} />
        </label>
      </div>

      <footer>
        <p className="bad" role="status">{problem}</p>
        {onDone && <button type="button" className="btn" onClick={onDone}>Cancel</button>}
        <button className={isUnread ? "btn" : "btn btn-primary"} disabled={isBusy}>Save and check</button>
      </footer>
    </form>
  );
}
