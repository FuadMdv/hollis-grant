"use client";

import { Building2, Link2, Plus, Search, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MapRow } from "@/lib/conflict-map";
import type { Kind } from "@/lib/types";
import type { RecordView } from "@/server/people-record";
import type { RecordChange } from "@/server/requests";
import { LineMap } from "../home/ConflictMap";
import { Entry, Folders, Mail, OpenHead } from "../Mail";
import { PARTY_LABEL } from "../matters/PartyList";
import { send, useAction } from "../useAction";
import { AddAlias, AddConnection, AddName } from "./RecordForms";
import { searchNames } from "./search-names";

type Box = "linked" | Kind;
const BOXES: { id: Box; label: string; holds: (item: RecordView) => boolean }[] = [
  { id: "linked", label: "Connected", holds: ({ links }) => links.length > 0 },
  { id: "person", label: "People", holds: ({ kind }) => kind === "person" },
  { id: "company", label: "Companies", holds: ({ kind }) => kind === "company" },
];
const FIRST_NAMES = 40;

/** Every name on file, and how the chosen one leads to our matters. A conflict check walks the same lines. */
export function PeopleDesk({ names, mayRemove }: { names: RecordView[]; mayRemove: boolean }) {
  const [box, setBox] = useState<Box>(names.some(({ links }) => links.length) ? "linked" : "person");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showsAll, setShowsAll] = useState(false);
  const [isAdding, setAdding] = useState(false);

  const namesIn = (id: Box) => names.filter(BOXES.find((item) => item.id === id)!.holds);
  const shown = query.trim() ? searchNames(names, query) : namesIn(box).sort((a, b) => a.name.localeCompare(b.name));
  const picked = names.find(({ id }) => id === chosenId);
  const chosen: RecordView | undefined = picked ?? shown[0];

  // Second names count too, as in the line under every conflict check.
  const namesOnFile = names.reduce((sum, { aliases }) => sum + 1 + aliases.length, 0);

  const open = (id: string | null) => { setChosenId(id); setQuery(""); };

  return (
    <Mail
      onPhone={picked ? "letter" : "list"}
      bar={
        <>
          <button className="btn" onClick={() => setAdding(true)}><Plus /> New name</button>
          <Folders openId={box} onOpen={(id) => { setBox(id); setShowsAll(false); open(null); }} folders={BOXES.map(({ id, label }) => ({ id, label, count: namesIn(id).length }))} />
        </>
      }
      title={`${namesOnFile} names on file`}
      open={chosen ? <OpenName key={chosen.id} item={chosen} names={names} mayRemove={mayRemove} onBack={() => setChosenId(null)} onOpen={open} /> : <p className="people-none">No name fits.</p>}
    >
      <label className="search">
        <Search />
        <input aria-label="Search names" placeholder="Search all names" value={query} onChange={(e) => { setQuery(e.target.value); setChosenId(null); }} />
      </label>
      <ul>
        {(showsAll ? shown : shown.slice(0, FIRST_NAMES)).map((item) => (
          <Entry
            key={item.id} isOpen={item === chosen} onOpen={() => setChosenId(item.id)} name={item.name} line={mattersLine(item)}
            state={item.links.map(({ label, other }) => `${label} ${other}`).join(", ") || "No connections"}
          />
        ))}
      </ul>
      {!showsAll && shown.length > FIRST_NAMES && <button className="btn people-more" onClick={() => setShowsAll(true)}>Show {shown.length - FIRST_NAMES} more</button>}
      {isAdding && <AddName onClose={() => setAdding(false)} onAdded={(id) => { setAdding(false); open(id); }} />}
    </Mail>
  );
}

/** "Client, 2 matters" */
function mattersLine({ matters }: RecordView) {
  if (!matters.length) return "On no matter";
  const roles = new Set(matters.map(({ role }) => PARTY_LABEL[role]));
  return `${[...roles].join(", ")}, ${matters.length === 1 ? "1 matter" : `${matters.length} matters`}`;
}

/** Its own matters first, then the ones one step away. */
function rowsOf({ matters, links }: RecordView): MapRow[] {
  const matterNode = ({ title, role, isOpen }: RecordView["matters"][number]) => ({ name: title, note: `${PARTY_LABEL[role]}, ${isOpen ? "open" : "closed"}` });
  return [
    ...matters.map((matter): MapRow => ({ id: matter.number, ...matterNode(matter), concern: null, way: [], matter })),
    ...links.flatMap(({ otherId, type, other, label, matters: theirs }): MapRow[] => {
      const row = { id: `${type} ${otherId}`, name: other, note: label, concern: null };
      return theirs.length ? theirs.map((matter) => ({ ...row, id: `${row.id} ${matter.number}`, way: [matterNode(matter)], matter })) : [{ ...row, way: [], matter: null }];
    }),
  ];
}

type OpenNameProps = { item: RecordView; names: RecordView[]; mayRemove: boolean; onBack: () => void; onOpen: (id: string) => void };

function OpenName({ item, names, mayRemove, onBack, onOpen }: OpenNameProps) {
  const { id, name, kind, aliases, links } = item;
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  const [form, setForm] = useState<"connection" | "alias" | null>(null);
  const rows = rowsOf(item);

  const remove = (change: RecordChange) => run(async () => {
    await send("POST", "/api/record", change);
    router.refresh();
  });
  const closeForm = () => setForm(null);

  return (
    <>
      <OpenHead title={name} note={kind === "person" ? "Person" : "Company"} back={onBack}>
        <button className="btn" onClick={() => setForm("connection")}><Link2 /> Add a connection</button>
      </OpenHead>
      {rows.length > 0 && (
        <LineMap label={`How ${name} leads to our matters`} rows={rows} end="On no matter" start={<>{kind === "person" ? <UserRound /> : <Building2 />}<b>{name}</b></>}>
          A conflict check follows these lines
        </LineMap>
      )}
      <div className="people-cards">
        <section className="tray">
          <header><h2><Link2 /> Connections</h2></header>
          <ul>
            {links.map(({ from, to, type, otherId, other, label }) => (
              <li key={`${type} ${otherId}`}>
                <p><small>{label}</small><button className="text-button" onClick={() => onOpen(otherId)}>{other}</button></p>
                {mayRemove && <button className="btn btn-square" aria-label={`Remove: ${label} ${other}`} disabled={isBusy} onClick={() => remove({ do: "disconnect", id, from, to, type })}><X /></button>}
              </li>
            ))}
          </ul>
          {!links.length && <p className="quiet">No spouse, company or owner on file.</p>}
        </section>
        <section className="tray">
          <header><h2><UserRound /> Other names</h2><button className="text-button" onClick={() => setForm("alias")}>Add a name</button></header>
          <ul>
            {aliases.map((alias) => (
              <li key={alias}>
                <p><small>Also known as</small><b>{alias}</b></p>
                {mayRemove && <button className="btn btn-square" aria-label={`Remove the name ${alias}`} disabled={isBusy} onClick={() => remove({ do: "remove alias", id, alias })}><X /></button>}
              </li>
            ))}
          </ul>
          {!aliases.length && <p className="quiet">A maiden name or a trade name goes here.</p>}
        </section>
      </div>
      {problem && <p className="bad people-none" role="status">{problem}</p>}
      {form === "connection" && <AddConnection item={item} names={names} onClose={closeForm} />}
      {form === "alias" && <AddAlias item={item} onClose={closeForm} />}
    </>
  );
}
