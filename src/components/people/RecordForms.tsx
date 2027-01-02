"use client";

import { Check, Link2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { TIES, tiesFor, type TieName } from "@/lib/relations";
import type { Kind } from "@/lib/types";
import type { RecordView } from "@/server/people-record";
import type { RecordChange } from "@/server/requests";
import { Drawer } from "../Drawer";
import { send, useAction } from "../useAction";
import { searchNames } from "./search-names";

type RecordFormProps = { title: string; button: ReactNode; isReady?: boolean; change: (form: FormData) => RecordChange; onClose: () => void; onSaved?: (id: string) => void; children: ReactNode };

/** A drawer with one change to the names on file. */
function RecordForm({ title, button, isReady = true, change, onClose, onSaved, children }: RecordFormProps) {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = change(new FormData(event.currentTarget));
    run(async () => {
      const { id } = await send<{ id: string }>("POST", "/api/record", body);
      router.refresh();
      onSaved?.(id);
      onClose();
    });
  }

  return (
    <Drawer title={title} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        {children}
        {problem && <p className="bad" role="status">{problem}</p>}
        <button className="btn btn-primary" disabled={isBusy || !isReady}>{button}</button>
      </form>
    </Drawer>
  );
}

export function AddName({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) {
  return (
    <RecordForm
      title="New name" button={<><Plus /> Add the name</>} onClose={onClose} onSaved={onAdded}
      change={(form) => ({ do: "add name", name: String(form.get("name")), kind: form.get("kind") as Kind })}
    >
      <p className="quiet">For people and companies the firm knew before this app. Checks find them from now on.</p>
      <label className="field"><span>Full name</span><input className="input" name="name" required minLength={2} maxLength={120} autoComplete="off" /></label>
      <label className="field"><span>Person or company</span>
        <select name="kind"><option value="person">Person</option><option value="company">Company</option></select>
      </label>
    </RecordForm>
  );
}

export function AddAlias({ item: { id, name }, onClose }: { item: RecordView; onClose: () => void }) {
  return (
    <RecordForm title={name} button={<><Plus /> Add the name</>} onClose={onClose} change={(form) => ({ do: "add alias", id, alias: String(form.get("alias")) })}>
      <label className="field"><span>Also known as</span><input className="input" name="alias" required minLength={2} maxLength={120} autoComplete="off" /></label>
    </RecordForm>
  );
}

const SUGGESTIONS = 5;

/** The other name is chosen from the file. Only a name that is not there yet is added. */
export function AddConnection({ item, names, onClose }: { item: RecordView; names: RecordView[]; onClose: () => void }) {
  const ties = tiesFor(item.kind);
  const [tie, setTie] = useState<TieName>(ties[0]);
  const [query, setQuery] = useState("");
  /** An id from the file, or "new" for the name as it is typed. */
  const [choice, setChoice] = useState<string | null>(null);

  const kind = TIES[tie].other;
  const typed = query.trim();
  const found = typed.length > 1 ? searchNames(names.filter((one) => one.kind === kind && one.id !== item.id), typed).slice(0, SUGGESTIONS) : [];

  return (
    <RecordForm
      title={item.name} button={<><Link2 /> Add the connection</>} isReady={choice !== null} onClose={onClose}
      change={() => ({ do: "connect", id: item.id, tie, other: choice === "new" ? { name: typed, kind } : { id: choice! } })}
    >
      <label className="field"><span>{item.kind === "person" ? "This person" : "This company"}</span>
        <select value={tie} onChange={(e) => { setTie(e.target.value as TieName); setChoice(null); }}>
          {ties.map((one) => <option key={one} value={one}>{TIES[one].label.toLowerCase()}</option>)}
        </select>
      </label>
      <label className="field"><span>{kind === "person" ? "Person" : "Company"}</span>
        <input className="input" value={query} maxLength={120} autoComplete="off" placeholder="Start typing the name" onChange={(e) => { setQuery(e.target.value); setChoice(null); }} />
      </label>
      {typed.length > 1 && (
        <ul className="name-choices">
          {found.map((one) => <Choice key={one.id} isChosen={choice === one.id} onChoose={() => setChoice(one.id)} name={one.name} note={one.matters[0]?.title ?? "On no matter"} />)}
          <Choice isChosen={choice === "new"} onChoose={() => setChoice("new")} name={typed} note={found.length ? "None of these, add it as a new name" : "Not on file yet, add it"} />
        </ul>
      )}
    </RecordForm>
  );
}

const Choice = ({ name, note, isChosen, onChoose }: { name: string; note: string; isChosen: boolean; onChoose: () => void }) => (
  <li><button type="button" aria-pressed={isChosen} onClick={onChoose}><b>{name}</b><small>{note}</small>{isChosen && <Check />}</button></li>
);
