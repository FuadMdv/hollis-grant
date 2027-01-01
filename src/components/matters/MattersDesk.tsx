"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { formatDay, formatMoment, today } from "@/lib/clock";
import { searchMatters } from "@/lib/matter-search";
import { AREA_LABEL, AREAS, type Area } from "@/lib/types";
import type { DeadlineView } from "@/server/case-views";
import type { MatterView } from "@/server/views";
import { Entry, Folders, Mail, OpenHead } from "../Mail";
import { CaseFiles } from "./CaseFiles";
import { MatterDrawer } from "./MatterDrawer";

type Box = "open" | Area | "closed";
const BOXES: { id: Box; label: string }[] = [
  { id: "open", label: "Open" },
  ...AREAS.map((area) => ({ id: area, label: AREA_LABEL[area] })),
  { id: "closed", label: "Closed" },
];
const isIn = ({ isOpen, area }: MatterView, box: Box) => (box === "closed" ? !isOpen : isOpen && (box === "open" || box === area));

const EVERYONE = "Everyone";

/** Who carries which matters: the attorneys on the left, the case files of one of them on the right. A search looks through all files. */
export function MattersDesk({ matters, dates }: { matters: MatterView[]; dates: DeadlineView[] }) {
  const [box, setBox] = useState<Box>("open");
  const [attorney, setAttorney] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<MatterView | null>(null);

  const inBox = matters.filter((matter) => isIn(matter, box));
  const filesOf = (name: string) => (name === EVERYONE ? inBox : inBox.filter((matter) => matter.attorney === name));
  // The fullest desk stands on top.
  const people = [...new Set(inBox.map((matter) => matter.attorney))].sort((a, b) => filesOf(b).length - filesOf(a).length || a.localeCompare(b));
  // The later dates go in first, so the nearest one of each matter stays.
  const nextDates = new Map(dates.toSorted((a, b) => b.on.localeCompare(a.on)).map((date) => [date.number, date]));
  const openName = attorney ?? EVERYONE;
  const isSearching = Boolean(query.trim());
  const shown = isSearching ? searchMatters(matters, query) : filesOf(openName);

  return (
    <Mail
      onPhone={attorney ? "letter" : "list"}
      bar={<><Folders openId={box} onOpen={(id) => { setBox(id); setAttorney(null); setQuery(""); }} folders={BOXES.map((item) => ({ ...item, count: matters.filter((matter) => isIn(matter, item.id)).length }))} /><p>{formatDay(today())}</p></>}
      title={`${matters.filter(({ isOpen }) => isOpen).length} open matters`}
      open={
        <>
          <OpenHead title={isSearching ? foundIn(shown.length) : openName} note={isSearching ? "A search here is not a conflict check." : undefined} back={() => { setAttorney(null); setQuery(""); }}>
            <label className="search">
              <Search />
              <input aria-label="Search matters" placeholder="Name, matter or number" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </OpenHead>
          <CaseFiles key={`${box} ${openName} ${query}`} matters={shown} nextDates={nextDates} withAttorney={isSearching || openName === EVERYONE} onChoose={setChosen} />
          {chosen && <MatterDrawer matter={chosen} onClose={() => setChosen(null)} />}
        </>
      }
    >
      <ul>
        {[EVERYONE, ...people].map((name) => {
          const files = filesOf(name);
          const next = files.flatMap(({ number }) => nextDates.get(number) ?? []).sort((a, b) => a.on.localeCompare(b.on))[0];
          return (
            <Entry
              key={name} isOpen={!isSearching && name === openName} onOpen={() => { setAttorney(name); setQuery(""); }} name={name} side={files.length}
              line={box === "closed" ? `Last closed ${formatMoment(files.map(({ closedOn }) => closedOn ?? "").sort().at(-1)!)}` : next?.title ?? "No date yet"}
              state={box === "closed" ? "Closed matters" : next ? (next.on === today() ? "Today" : formatMoment(next.on)) : "Nothing due"}
            />
          );
        })}
      </ul>
    </Mail>
  );
}

const foundIn = (count: number) => (count === 0 ? "No matter fits" : count === 1 ? "1 matter found" : `${count} matters found`);
