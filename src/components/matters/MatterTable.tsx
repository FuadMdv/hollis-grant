import { FolderOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AreaIcon } from "@/components/AreaIcon";
import { formatDate } from "@/lib/clock";
import type { MatterView } from "@/server/views";

/** So many fit on a laptop. */
const FIRST_ROWS = 12;

type MatterTableProps = {
  title: string;
  matters: MatterView[];
  /** A closed matter has no page of its own, only its names. */
  onChoose: (matter: MatterView) => void;
  /** Clears the search. Null when nothing is searched for. */
  onReset: (() => void) | null;
};

/** The open matters on top, then the closed ones, the newest first. */
export function MatterTable({ title, matters, onChoose, onReset }: MatterTableProps) {
  const [showsAll, setShowsAll] = useState(false);
  const sorted = [...matters].sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || b.openedOn.localeCompare(a.openedOn));
  const rest = sorted.length - FIRST_ROWS;
  return (
    <section className="tray matter-table">
      <header>
        <h2><FolderOpen /> {title}</h2>
        {onReset && <button className="text-button" onClick={onReset}>Show open</button>}
      </header>
      <div className="tray-card">
        {!matters.length && <p className="quiet">No matter fits. Try a last name or a number like 2026-041. A search here is not a conflict check.</p>}
        <ul>
          {(showsAll ? sorted : sorted.slice(0, FIRST_ROWS)).map((matter) => (
            <li key={matter.id}>
              {matter.isOpen
                ? <Link href={`/matters/${matter.number}`}><Row matter={matter} /></Link>
                : <button onClick={() => onChoose(matter)}><Row matter={matter} /></button>}
            </li>
          ))}
        </ul>
        {rest > 0 && !showsAll && <button className="text-button" onClick={() => setShowsAll(true)}>Show {rest} more</button>}
      </div>
    </section>
  );
}

const Row = ({ matter: { area, title, attorney, isOpen, openedOn, number } }: { matter: MatterView }) => (
  <>
    <AreaIcon area={area} />
    <b>{title}</b>
    <span>{attorney}</span>
    <small>{isOpen ? `Since ${formatDate(openedOn)}` : "Closed"}</small>
    <small>{number}</small>
  </>
);
