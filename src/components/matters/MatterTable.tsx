import { FolderOpen } from "lucide-react";
import { useState } from "react";
import { AreaIcon } from "@/components/AreaIcon";
import { formatDate } from "@/lib/clock";
import type { MatterView } from "@/server/views";

/** So many fit on a laptop. */
const FIRST_ROWS = 12;

type MatterTableProps = {
  title: string;
  matters: MatterView[];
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
              <button onClick={() => onChoose(matter)}>
                <AreaIcon area={matter.area} />
                <b>{matter.title}</b>
                <span>{matter.attorney}</span>
                <small>{matter.isOpen ? `Since ${formatDate(matter.openedOn)}` : "Closed"}</small>
                <small>{matter.number}</small>
              </button>
            </li>
          ))}
        </ul>
        {rest > 0 && !showsAll && <button className="text-button" onClick={() => setShowsAll(true)}>Show {rest} more</button>}
      </div>
    </section>
  );
}
