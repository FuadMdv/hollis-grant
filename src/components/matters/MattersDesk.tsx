"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { searchMatters } from "@/lib/matter-search";
import type { MatterView } from "@/server/views";
import { PageHead } from "../ui";
import { AttorneyLoad } from "./AttorneyLoad";
import { MatterDrawer } from "./MatterDrawer";
import { MatterTable } from "./MatterTable";

/** Who carries which matters. A search or an attorney's name narrows the table. */
export function MattersDesk({ matters }: { matters: MatterView[] }) {
  const [query, setQuery] = useState("");
  const [attorney, setAttorney] = useState<string | null>(null);
  const [chosen, setChosen] = useState<MatterView | null>(null);

  const isNarrowed = Boolean(query.trim() || attorney);
  const found = searchMatters(matters, query).filter((matter) => !attorney || matter.attorney === attorney);
  const open = matters.filter((matter) => matter.isOpen);

  return (
    <>
      <PageHead title="Matters" note={`${open.length} open, ${matters.length - open.length} closed since 2022.`}>
        <label className="search">
          <Search />
          <input aria-label="Search matters" placeholder="Name, matter or number" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </PageHead>
      <div className="matters">
        <MatterTable
          key={`${attorney} ${query}`}
          title={titleOf(found, query, attorney)}
          matters={isNarrowed ? found : open}
          onChoose={setChosen}
          onReset={isNarrowed ? () => { setQuery(""); setAttorney(null); } : null}
        />
        <AttorneyLoad matters={matters} attorney={attorney} onAttorney={(name) => setAttorney(name === attorney ? null : name)} />
      </div>
      {chosen && <MatterDrawer matter={chosen} onClose={() => setChosen(null)} />}
    </>
  );
}

function titleOf(found: MatterView[], query: string, attorney: string | null) {
  if (query.trim()) return found.length === 1 ? "1 matter found" : `${found.length || "No"} matters found`;
  return attorney ?? "Open now";
}
