"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { searchMatters } from "@/lib/matter-search";
import type { DeadlineView } from "@/server/case-views";
import type { MatterView } from "@/server/views";
import { PageHead } from "../ui";
import { AttorneyRow } from "./AttorneyRow";
import { MatterDrawer } from "./MatterDrawer";

/** Who carries which matters, a desk for each attorney. A search or an attorney's name also brings the closed ones. */
export function MattersDesk({ matters, dates }: { matters: MatterView[]; dates: DeadlineView[] }) {
  const [query, setQuery] = useState("");
  const [attorney, setAttorney] = useState<string | null>(null);
  const [chosen, setChosen] = useState<MatterView | null>(null);

  const isNarrowed = Boolean(query.trim() || attorney);
  const found = searchMatters(matters, query).filter((matter) => !attorney || matter.attorney === attorney);
  const open = matters.filter((matter) => matter.isOpen);
  const shown = isNarrowed ? found : open;
  const countOf = (name: string) => shown.filter((matter) => matter.attorney === name).length;
  // The fullest desk stands on top.
  const desks = [...new Set(shown.map((matter) => matter.attorney))].sort((a, b) => countOf(b) - countOf(a) || a.localeCompare(b));
  // The later dates go in first, so the nearest one of each matter stays.
  const nextDates = new Map([...dates].sort((a, b) => b.on.localeCompare(a.on)).map((date) => [date.number, date]));

  return (
    <>
      <PageHead title={`${open.length} open matters`} note={`${matters.length - open.length} closed since 2022.`}>
        <label className="search">
          <Search />
          <input aria-label="Search matters" placeholder="Name, matter or number" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </PageHead>
      {isNarrowed && (
        <p className="found">
          {titleOf(found, query, attorney)} <button className="text-button" onClick={() => { setQuery(""); setAttorney(null); }}>Show open</button>
        </p>
      )}
      <div className="desks">
        {desks.map((name) => (
          <AttorneyRow
            key={`${name} ${isNarrowed} ${query}`}
            name={name}
            matters={shown.filter((matter) => matter.attorney === name)}
            nextDates={nextDates}
            onAttorney={() => setAttorney(name === attorney ? null : name)}
            onChoose={setChosen}
          />
        ))}
      </div>
      {chosen && <MatterDrawer matter={chosen} onClose={() => setChosen(null)} />}
    </>
  );
}

function titleOf(found: MatterView[], query: string, attorney: string | null) {
  if (query.trim()) return found.length === 1 ? "1 matter found." : found.length ? `${found.length} matters found.` : "No matter fits. Try a last name or a number like 2026-041. A search here is not a conflict check.";
  return `All matters of ${attorney}.`;
}
