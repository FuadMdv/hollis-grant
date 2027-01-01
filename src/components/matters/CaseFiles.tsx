import Link from "next/link";
import { useState } from "react";
import { AreaIcon } from "@/components/AreaIcon";
import { formatDate, formatMoment, today } from "@/lib/clock";
import type { DeadlineView } from "@/server/case-views";
import type { MatterView } from "@/server/views";

/** Five rows on a wide screen. */
const FIRST_FILES = 15;

/** A matter without a date goes after all that have one. */
const NO_DATE = "9999";

type CaseFilesProps = {
  matters: MatterView[];
  /** The next date of each open matter, by its number. */
  nextDates: Map<string, DeadlineView>;
  withAttorney: boolean;
  /** A closed matter has no page of its own, only its names. */
  onChoose: (matter: MatterView) => void;
};

/** Case files with the nearest date first, and the closed ones last. */
export function CaseFiles({ matters, nextDates, withAttorney, onChoose }: CaseFilesProps) {
  const [showsAll, setShowsAll] = useState(false);
  const dateOf = ({ number }: MatterView) => nextDates.get(number)?.on ?? NO_DATE;
  const files = matters.toSorted((a, b) => Number(b.isOpen) - Number(a.isOpen) || dateOf(a).localeCompare(dateOf(b)) || b.openedOn.localeCompare(a.openedOn));
  const rest = files.length - FIRST_FILES;
  return (
    <div className="case-files">
      <ul>
        {(showsAll ? files : files.slice(0, FIRST_FILES)).map((matter) => {
          const next = nextDates.get(matter.number);
          const file = <CaseFile matter={matter} next={next} withAttorney={withAttorney} />;
          return (
            <li key={matter.id}>
              {matter.isOpen
                ? <Link className="case-file" data-today={next?.on === today() || undefined} href={`/matters/${matter.number}`}>{file}</Link>
                : <button className="case-file" data-closed onClick={() => onChoose(matter)}>{file}</button>}
            </li>
          );
        })}
      </ul>
      {rest > 0 && !showsAll && <button className="btn" onClick={() => setShowsAll(true)}>Show {rest} more</button>}
    </div>
  );
}

type CaseFileProps = { matter: MatterView; next?: DeadlineView; withAttorney: boolean };

function CaseFile({ matter: { area, title, attorney, isOpen, closedOn }, next, withAttorney }: CaseFileProps) {
  // "Dana Whitfield v. Brightwater LLC" takes two lines, a side on each. A purchase has its house on the second.
  const [client, other = "No other side"] = title.split(/(?= v\. )|, /);
  return (
    <>
      <AreaIcon area={area} />
      <b>{client}</b>
      <span>{other.trim()}</span>
      {withAttorney && <span>{attorney}</span>}
      <small>{next ? `${next.on === today() ? "Today" : formatMoment(next.on)}, ${next.title.toLowerCase()}` : isOpen ? "No date yet" : `Closed ${formatDate(closedOn!)}`}</small>
    </>
  );
}
