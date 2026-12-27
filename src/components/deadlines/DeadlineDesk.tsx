"use client";

import { CalendarDays, CalendarClock, UserCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { daysBetween, formatDate, formatDay, formatMoment, TODAY } from "@/lib/clock";
import type { DeadlineView } from "@/server/case-views";
import { DeadlineButton } from "../matter/DatesCard";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/** So many of the later dates show at first. */
const FIRST_LATER = 4;

const keyOf = ({ matterId, id }: DeadlineView) => `${matterId}/${id}`;

/** Four weeks of dates from every matter, and the chosen one. */
export function DeadlineDesk({ deadlines, weeks }: { deadlines: DeadlineView[]; weeks: string[][] }) {
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [showsAll, setShowsAll] = useState(false);
  // The first thing to look at: a date nobody has confirmed, then the nearest one.
  const open = deadlines.filter(({ doneOn }) => !doneOn);
  const chosen = deadlines.find((deadline) => keyOf(deadline) === chosenKey) ?? open.find((deadline) => deadline.mayConfirm) ?? open[0] ?? deadlines[0];
  const lastDay = weeks[weeks.length - 1][4];
  const later = deadlines.filter(({ on }) => on > lastDay);

  const item = (deadline: DeadlineView) => (
    <button key={keyOf(deadline)} aria-pressed={deadline === chosen} data-done={deadline.doneOn ? true : undefined} data-open={deadline.confirmedBy ? undefined : true} onClick={() => setChosenKey(keyOf(deadline))}>
      <b>{deadline.client}</b>
      <small>{deadline.title}</small>
    </button>
  );

  return (
    <div className="diary">
      <section className="tray">
        <header>
          <h2><CalendarDays /> Next four weeks</h2>
          <p className="diary-key">To confirm</p>
        </header>
        <div className="tray-card">
          <ul className="diary-names" aria-hidden="true">{WEEKDAYS.map((name) => <li key={name}>{name}</li>)}</ul>
          <ol className="diary-days">
            {weeks.flat().map((day) => {
              const due = deadlines.filter(({ on }) => on === day);
              return (
                <li key={day} data-today={day === TODAY || undefined} data-empty={!due.length || undefined}>
                  <time dateTime={day}>{day === TODAY ? "Today" : formatMoment(day)}</time>
                  {due.map(item)}
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <div>
        {chosen && <DeadlineCard deadline={chosen} />}
        {later.length > 0 && (
          <section className="tray later">
            <header>
              <h2><CalendarClock /> Later</h2>
              {later.length > FIRST_LATER && <button className="text-button" onClick={() => setShowsAll(!showsAll)}>{showsAll ? "Show fewer" : `Show all ${later.length}`}</button>}
            </header>
            <ul className="tray-card">{(showsAll ? later : later.slice(0, FIRST_LATER)).map((deadline) => <li key={keyOf(deadline)}><time dateTime={deadline.on}>{formatMoment(deadline.on)}</time>{item(deadline)}</li>)}</ul>
          </section>
        )}
      </div>
    </div>
  );
}

function DeadlineCard({ deadline }: { deadline: DeadlineView }) {
  const { title, on, matterTitle, number, addedBy, confirmedBy, doneOn } = deadline;
  const days = daysBetween(TODAY, on);
  return (
    <section className="tray deadline">
      <h2><UserCheck /> {doneOn ? "Done" : confirmedBy ? "Confirmed" : "To confirm"}</h2>
      <div className="tray-card">
        <h3>{title}</h3>
        <p>{formatDay(on)}{doneOn ? "" : days === 0 ? ", today" : `, in ${days} ${days === 1 ? "day" : "days"}`}</p>
        <dl className="facts">
          <div><dt>Matter</dt><dd><Link href={`/matters/${number}`}>{matterTitle}</Link></dd></div>
          <div><dt>Added by</dt><dd>{addedBy}</dd></div>
          <div><dt>Confirmed by</dt><dd>{confirmedBy ?? "Nobody yet"}</dd></div>
          {doneOn && <div><dt>Done</dt><dd>{formatDate(doneOn)}</dd></div>}
        </dl>
        <DeadlineButton deadline={deadline} isMain />
      </div>
    </section>
  );
}
