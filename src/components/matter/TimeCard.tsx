"use client";

import { Clock, Plus, Receipt } from "lucide-react";
import { useState, type FormEvent } from "react";
import { dollars, hoursOf } from "@/lib/case-file";
import { formatMoment, today } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";
import { DateInput } from "../DateInput";
import { Drawer } from "../Drawer";
import { DepositFill } from "./DepositFill";
import { useCaseStep } from "./useCaseStep";

const FIRST_ROWS = 6;

/** Work that is not on an invoice yet, laid into the deposit. A piece of the bar and its line below light up together. */
export function TimeCard({ item }: { item: CaseView }) {
  const { id, time, next, held, mayLead, attorney } = item;
  const [isAdding, setAdding] = useState(false);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [showsAll, setShowsAll] = useState(false);
  const { isBusy, problem, take } = useCaseStep(id);
  return (
    <section className="tray time">
      <header>
        <h2><Clock /> Not billed yet</h2>
        <button className="text-button" onClick={() => setAdding(true)}>Add time</button>
      </header>
      <div className="tray-card">
        <div className="time-total">
          <p className="big"><b>{dollars(next.amount)}</b> <small>{hoursOf(next.hours)}</small></p>
          {time.length > 0 && (mayLead
            ? <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "invoice" })}><Receipt /> Make the invoice</button>
            : <small>{attorney} makes the invoice</small>)}
        </div>
        {problem && <p className="bad" role="status">{problem}</p>}
        {time.length > 0 && <DepositFill time={time} held={held} chosenId={chosenId} onChoose={(id) => { setChosenId(id); setShowsAll(true); }} />}
        {time.length > 0 && <p className="quiet">{payment(next)}</p>}
        <ul className="lines">
          {(showsAll ? time : time.slice(0, FIRST_ROWS)).map(({ id, on, note, person, hours, amount }) => (
            <li key={id} data-chosen={id === chosenId || undefined} onMouseEnter={() => setChosenId(id)}>
              <time dateTime={on}>{formatMoment(on)}</time>
              <p><b>{note}</b><small>{person}, {hoursOf(hours)}</small></p>
              <span>{dollars(amount)}</span>
            </li>
          ))}
        </ul>
        {!time.length && <p className="quiet">Every hour is on an invoice.</p>}
        {time.length > FIRST_ROWS && !showsAll && <button className="text-button" onClick={() => setShowsAll(true)}>Show {time.length - FIRST_ROWS} more</button>}
      </div>
      {isAdding && <AddTime matterId={id} onClose={() => setAdding(false)} />}
    </section>
  );
}

export function payment({ fromDeposit, toPay }: CaseView["next"]) {
  if (!toPay) return "The deposit covers all of it.";
  return fromDeposit ? `${dollars(fromDeposit)} from the deposit, the client pays ${dollars(toPay)}.` : "The deposit is used up, the client pays all of it.";
}

function AddTime({ matterId, onClose }: { matterId: string; onClose: () => void }) {
  const [on, setOn] = useState<string | null>(today());
  const { isBusy, problem, take } = useCaseStep(matterId);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    take({ do: "time", on: on ?? "", hours: Number(form.get("hours")), note: String(form.get("note")) }, onClose);
  }
  return (
    <Drawer title="Add time" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field"><span>What was done</span><input className="input" name="note" required minLength={3} maxLength={200} /></label>
        <label className="field"><span>Hours</span><input className="input" name="hours" type="number" step="0.05" min="0.1" max="16" required /></label>
        <label className="field"><span>Day</span><DateInput value={on} onChange={setOn} /></label>
        {problem && <p className="bad" role="status">{problem}</p>}
        <button className="btn btn-primary" disabled={isBusy}><Plus /> Add</button>
      </form>
    </Drawer>
  );
}
