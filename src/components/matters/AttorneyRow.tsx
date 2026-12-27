import Link from "next/link";
import { useState } from "react";
import { AreaIcon } from "@/components/AreaIcon";
import { Initials } from "@/components/Initials";
import { formatDate, formatMoment, TODAY } from "@/lib/clock";
import type { DeadlineView } from "@/server/case-views";
import type { MatterView } from "@/server/views";

/** So many case files of one attorney show at first: one row on a wide screen. */
const FIRST_FILES = 3;

/** A matter without a date goes after all that have one. */
const NO_DATE = "9999";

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

/** The desk of one attorney: the case files with the nearest date first, and the closed ones last. */
export function AttorneyRow({ name, matters, nextDates, onAttorney, onChoose }: AttorneyRowProps) {
  const [showsAll, setShowsAll] = useState(false);
  const dateOf = ({ number }: MatterView) => nextDates.get(number)?.on ?? NO_DATE;
  const files = [...matters].sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || dateOf(a).localeCompare(dateOf(b)) || b.openedOn.localeCompare(a.openedOn));
  const open = files.filter((matter) => matter.isOpen).length;
  const rest = files.length - FIRST_FILES;
  return (
    <section className="attorney">
      <button className="desk-person" onClick={onAttorney}>
        <Initials name={name} />
        <span><b>{name}</b><small>{open ? `${open} open` : "Nothing open"}</small></span>
      </button>
      <ul>
        {(showsAll ? files : files.slice(0, FIRST_FILES)).map((matter) => (
          <li key={matter.id}>
            {matter.isOpen
              ? <Link className="case-file" data-today={nextDates.get(matter.number)?.on === TODAY || undefined} href={`/matters/${matter.number}`}><CaseFile matter={matter} next={nextDates.get(matter.number)} /></Link>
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
      <small>{next ? `${next.on === TODAY ? "Today" : formatMoment(next.on)}, ${next.title.toLowerCase()}` : isOpen ? "No date yet" : `Closed ${formatDate(closedOn!)}`}</small>
    </>
  );
}
