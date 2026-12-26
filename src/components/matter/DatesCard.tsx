"use client";

import { CalendarClock, Check, Plus, UserCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatDate } from "@/lib/clock";
import type { DeadlineView } from "@/server/case-views";
import { DateInput } from "../DateInput";
import { Drawer } from "../Drawer";
import { useCaseStep } from "./useCaseStep";

/** The dates of one matter. */
export function DatesCard({ matterId, deadlines }: { matterId: string; deadlines: DeadlineView[] }) {
  const [isAdding, setAdding] = useState(false);
  return (
    <section className="tray dates">
      <header>
        <h2><CalendarClock /> Dates</h2>
        <button className="text-button" onClick={() => setAdding(true)}>Add a date</button>
      </header>
      <div className="tray-card">
        <ul className="lines">
          {deadlines.map((deadline) => (
            <li key={deadline.id}>
              <time dateTime={deadline.on}>{formatDate(deadline.on)}</time>
              <p><b>{deadline.title}</b><small>{confirmationOf(deadline)}</small></p>
              <DeadlineButton deadline={deadline} />
            </li>
          ))}
        </ul>
        {!deadlines.length && <p className="quiet">No dates yet.</p>}
      </div>
      {isAdding && <AddDate matterId={matterId} onClose={() => setAdding(false)} />}
    </section>
  );
}

export function confirmationOf({ addedBy, confirmedBy, doneOn }: DeadlineView) {
  if (doneOn) return `Done ${formatDate(doneOn)}`;
  return confirmedBy ? `Confirmed by ${confirmedBy}` : `Added by ${addedBy}, not confirmed`;
}

/** Confirm first, then finish. The person who added a date sees no button until somebody else has confirmed it. */
export function DeadlineButton({ deadline: { id, matterId, confirmedBy, doneOn, mayConfirm }, isMain }: { deadline: DeadlineView; isMain?: boolean }) {
  const { isBusy, problem, take } = useCaseStep(matterId);
  if (doneOn) return null;
  if (!confirmedBy && !mayConfirm) return <small>Waits for a colleague</small>;
  return (
    <>
      {problem && <p className="bad" role="status">{problem}</p>}
      <button className={isMain ? "btn btn-primary" : "btn"} disabled={isBusy} onClick={() => take({ do: confirmedBy ? "finish deadline" : "confirm deadline", id })}>
        {confirmedBy ? <><Check /> Done</> : <><UserCheck /> Confirm the date</>}
      </button>
    </>
  );
}

function AddDate({ matterId, onClose }: { matterId: string; onClose: () => void }) {
  const [on, setOn] = useState<string | null>(null);
  const { isBusy, problem, take } = useCaseStep(matterId);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    take({ do: "deadline", on: on ?? "", title: String(new FormData(event.currentTarget).get("title")) }, onClose);
  }
  return (
    <Drawer title="Add a date" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field"><span>What is due</span><input className="input" name="title" required minLength={3} maxLength={80} /></label>
        <label className="field"><span>Date on the court paper</span><DateInput value={on} onChange={setOn} allows="future" /></label>
        <p className="quiet">A colleague confirms it, so a slip cannot cost us the case.</p>
        {problem && <p className="bad" role="status">{problem}</p>}
        <button className="btn btn-primary" disabled={isBusy}><Plus /> Add</button>
      </form>
    </Drawer>
  );
}
