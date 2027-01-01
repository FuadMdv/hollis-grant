"use client";

import { CalendarCheck, CalendarClock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { daysBetween, formatDay, formatMoment, today } from "@/lib/clock";
import type { DeadlineView } from "@/server/case-views";
import { Entry, Folders, Mail } from "../Mail";
import { confirmationOf, DeadlineButton } from "../matter/DatesCard";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

type Box = "confirm" | "today" | "open" | "done";
const BOXES: { id: Box; label: string; holds: (deadline: DeadlineView) => boolean }[] = [
  { id: "confirm", label: "To confirm", holds: ({ confirmedBy, doneOn }) => !confirmedBy && !doneOn },
  { id: "today", label: "Due today", holds: ({ on, doneOn }) => on === today() && !doneOn },
  { id: "open", label: "All open", holds: ({ doneOn }) => !doneOn },
  { id: "done", label: "Done", holds: ({ doneOn }) => Boolean(doneOn) },
];

const keyOf = ({ matterId, id }: DeadlineView) => `${matterId}/${id}`;

/** The dates of every matter: a folder of them on the left, two weeks and the chosen date on the right. */
export function DeadlineDesk({ deadlines, weeks }: { deadlines: DeadlineView[]; weeks: string[][] }) {
  const datesIn = (id: Box) => deadlines.filter(BOXES.find((box) => box.id === id)!.holds);
  const toConfirm = datesIn("confirm").length;
  const [boxId, setBoxId] = useState<Box>(toConfirm ? "confirm" : "open");
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const shown = datesIn(boxId);
  // A date that was just confirmed leaves its folder but stays open.
  const picked = deadlines.find((deadline) => keyOf(deadline) === chosenKey);
  const chosen: DeadlineView | undefined = picked ?? shown.find(({ mayConfirm }) => mayConfirm) ?? shown[0] ?? deadlines[0];

  return (
    <Mail
      onPhone={picked ? "letter" : "list"}
      bar={
        <>
          <Folders openId={boxId} onOpen={(id) => { setBoxId(id); setChosenKey(null); }} folders={BOXES.map(({ id, label }) => ({ id, label, count: datesIn(id).length }))} />
          <p>{formatDay(today())}</p>
        </>
      }
      title={!deadlines.length ? "No dates yet" : toConfirm ? `${toConfirm} ${toConfirm === 1 ? "date" : "dates"} to confirm` : "Every date is confirmed"}
      open={
        <>
          <TwoWeeks deadlines={deadlines} weeks={weeks} chosen={chosen} onChoose={(deadline) => setChosenKey(keyOf(deadline))} />
          {chosen && <ChosenDate deadline={chosen} onBack={() => setChosenKey(null)} />}
        </>
      }
    >
      <ul>
        {shown.map((deadline) => (
          <Entry
            key={keyOf(deadline)} isOpen={deadline === chosen} onOpen={() => setChosenKey(keyOf(deadline))}
            name={deadline.client} side={deadline.on === today() ? "Today" : formatMoment(deadline.on)} line={deadline.title} state={confirmationOf(deadline)}
          />
        ))}
      </ul>
      {!shown.length && <p className="quiet">No dates here.</p>}
    </Mail>
  );
}

type TwoWeeksProps = { deadlines: DeadlineView[]; weeks: string[][]; chosen: DeadlineView | undefined; onChoose: (deadline: DeadlineView) => void };

function TwoWeeks({ deadlines, weeks, chosen, onChoose }: TwoWeeksProps) {
  return (
    <div className="diary">
      <header><h2>Next two weeks</h2><p>To confirm</p></header>
      <ul className="diary-names" aria-hidden="true">{WEEKDAYS.map((name) => <li key={name}>{name}</li>)}</ul>
      <ol className="diary-days">
        {weeks.flat().map((day) => (
          <li key={day} data-today={day === today() || undefined}>
            <time dateTime={day}>{day === today() ? "Today" : formatMoment(day)}</time>
            {deadlines.filter(({ on }) => on === day).map((deadline) => (
              <button key={keyOf(deadline)} aria-pressed={deadline === chosen} data-done={deadline.doneOn ? true : undefined} data-open={deadline.confirmedBy ? undefined : true} onClick={() => onChoose(deadline)}>
                <b>{deadline.client}</b>
                <small>{deadline.title}</small>
              </button>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ChosenDate({ deadline, onBack }: { deadline: DeadlineView; onBack: () => void }) {
  const { title, on, matterTitle, number, doneOn } = deadline;
  const days = daysBetween(today(), on);
  const when = doneOn ? "" : days === 0 ? ", today" : days < 0 ? ", overdue" : `, in ${days} ${days === 1 ? "day" : "days"}`;
  return (
    <section className="answer" aria-label="Chosen date">
      <button className="btn open-back" onClick={onBack}>Back</button>
      <header>
        <h2>{doneOn ? <CalendarCheck /> : <CalendarClock />} {title}</h2>
        <p>{formatDay(on)}{when}. <Link href={`/matters/${number}`}>{matterTitle}</Link></p>
      </header>
      <DeadlineButton deadline={deadline} isMain />
    </section>
  );
}
