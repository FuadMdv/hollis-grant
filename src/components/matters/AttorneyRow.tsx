import Link from "next/link";
import { useState } from "react";
import { AreaIcon } from "@/components/AreaIcon";
import { Initials } from "@/components/Initials";
import { formatDate, formatMoment, TODAY } from "@/lib/clock";
import type { DeadlineView } from "@/server/case-views";
import type { MatterView } from "@/server/views";

/** So many case files of one attorney show at first. */
const FIRST_FILES = 8;

type AttorneyRowProps = {
  name: string;
  matters: MatterView[];
  /** The next date of each open matter, by its number. */
  nextDates: Map<string, DeadlineView>;
  /** Shows this attorney alone, with the closed matters too. */
  onAttorney: () => void;
  /** A closed matter has no page of its own, only its names. */
  onChoose: (matter: MatterView) => void;
};

/** The desk of one attorney: every case file on it, the newest first and the closed ones last. */
export function AttorneyRow({ name, matters, nextDates, onAttorney, onChoose }: AttorneyRowProps) {
  const [showsAll, setShowsAll] = useState(false);
  const files = [...matters].sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || b.openedOn.localeCompare(a.openedOn));
  const open = files.filter((matter) => matter.isOpen).length;
  const rest = files.length - FIRST_FILES;
  return (
    <section className="desk">
      <button className="desk-person" onClick={onAttorney}>
        <Initials name={name} />
        <span><b>{name}</b><small>{open ? `${open} open` : "Nothing open"}</small></span>
      </button>
      <ul>
        {(showsAll ? files : files.slice(0, FIRST_FILES)).map((matter) => (
          <li key={matter.id}>
            {matter.isOpen
              ? <Link className="case-file" href={`/matters/${matter.number}`}><CaseFile matter={matter} next={nextDates.get(matter.number)} /></Link>
              : <button className="case-file" data-closed onClick={() => onChoose(matter)}><CaseFile matter={matter} /></button>}
          </li>
        ))}
        {rest > 0 && !showsAll && <li><button className="text-button" onClick={() => setShowsAll(true)}>Show {rest} more</button></li>}
      </ul>
    </section>
  );
}

function CaseFile({ matter: { area, title, isOpen, closedOn }, next }: { matter: MatterView; next?: DeadlineView }) {
  // "Dana Whitfield v. Brightwater LLC" takes two lines, a side on each. A purchase has its house on the second.
  const [client, other = "No other side"] = title.split(/(?= v\. )|, /);
  return (
    <>
      <AreaIcon area={area} />
      <b>{client}</b>
      <span>{other.trim()}</span>
      <small data-today={next?.on === TODAY || undefined}>{next ? `${next.on === TODAY ? "Today" : formatMoment(next.on)}, ${next.title.toLowerCase()}` : isOpen ? "No date yet" : `Closed ${formatDate(closedOn!)}`}</small>
    </>
  );
}
