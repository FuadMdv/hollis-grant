import { randomUUID } from "node:crypto";
import { today } from "@/lib/clock";
import { isOpenOn, type FirmRecord } from "@/lib/conflicts";
import { compareNames } from "@/lib/names";
import { relationshipOf, relationshipProblem, tieLabel } from "@/lib/relations";
import type { Kind, Matter, MatterRole, Person, RecordEntry, Relationship } from "@/lib/types";
import { personName } from "./people";
import { Refusal } from "./refusal";
import type { RecordChange } from "./requests";
import type { Store } from "./store";

type MatterLine = { number: string; title: string; role: MatterRole; attorney: string; isOpen: boolean };
export type RecordView = RecordEntry & {
  matters: MatterLine[];
  /** What a conflict check reaches from here in one step. */
  links: (Relationship & { otherId: string; other: string; label: string; matters: MatterLine[] })[];
};

/** The names the firm knows and how they belong together. Every conflict check runs on what is written here. */
export function createPeopleRecord(store: Store) {
  return {
    async list(): Promise<RecordView[]> {
      return viewsOf(await store.record());
    },

    /** Anyone may add what they learn. A missing connection can hide a conflict, so only a partner takes something away. */
    async change(person: Person, change: RecordChange) {
      if ((change.do === "disconnect" || change.do === "remove alias") && person.role !== "partner") {
        throw new Refusal(403, "Only a partner can remove this. Without it a check may miss a conflict.");
      }
      return store.changeRecord((record) => apply(record, change));
    },
  };
}

function apply(record: Pick<FirmRecord, "entries" | "relationships">, change: RecordChange): { id: string } {
  if (change.do === "add name") return { id: addEntry(record, change.name, change.kind).id };

  const entry = findEntry(record, change.id);
  switch (change.do) {
    case "add alias":
      if ([entry.name, ...entry.aliases].some((name) => isSame(name, change.alias, entry.kind))) throw new Refusal(409, "This name is on file already.");
      entry.aliases = [...entry.aliases, change.alias];
      break;
    case "remove alias":
      entry.aliases = entry.aliases.filter((alias) => alias !== change.alias);
      break;
    case "connect": {
      const other = "id" in change.other ? findEntry(record, change.other.id) : addEntry(record, change.other.name, change.other.kind);
      const problem = relationshipProblem(change.tie, entry, other, record);
      if (problem) throw new Refusal(409, problem);
      record.relationships.push(relationshipOf(change.tie, entry.id, other.id));
      break;
    }
    case "disconnect": {
      const index = record.relationships.findIndex(({ from, to, type }) => type === change.type && from === change.from && to === change.to);
      if (index < 0) throw new Refusal(409, "Somebody has already removed this connection.");
      record.relationships.splice(index, 1);
    }
  }
  return { id: entry.id };
}

function findEntry({ entries }: Pick<FirmRecord, "entries">, id: string) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) throw new Refusal(404, "This name is not on file.");
  return entry;
}

const isSame = (a: string, b: string, kind: Kind) => ["exact", "format"].includes(compareNames({ name: a, kind }, { name: b, kind })?.reason ?? "");

function addEntry({ entries }: Pick<FirmRecord, "entries">, name: string, kind: Kind): RecordEntry {
  const known = entries.find((entry) => entry.kind === kind && [entry.name, ...entry.aliases].some((one) => isSame(one, name, kind)));
  if (known) throw new Refusal(409, `${known.name} is on file already. Choose it from the list.`);
  const entry: RecordEntry = { id: randomUUID(), name, kind, aliases: [] };
  entries.push(entry);
  return entry;
}

function viewsOf({ entries, relationships, matters }: FirmRecord): RecordView[] {
  const nameOf = new Map(entries.map(({ id, name }) => [id, name]));
  const mattersOf = new Map<string, MatterLine[]>();
  for (const matter of matters.toSorted((a, b) => b.openedOn.localeCompare(a.openedOn))) {
    for (const { recordId, role } of matter.parties) mattersOf.set(recordId, [...(mattersOf.get(recordId) ?? []), lineOf(matter, role)]);
  }
  return entries.map(({ id, name, kind, aliases }) => ({
    id, name, kind, aliases,
    matters: mattersOf.get(id) ?? [],
    links: relationships.filter(({ from, to }) => from === id || to === id).map((link) => {
      const isFrom = link.from === id;
      const otherId = isFrom ? link.to : link.from;
      return { ...link, otherId, other: nameOf.get(otherId)!, label: tieLabel(link.type, isFrom), matters: mattersOf.get(otherId) ?? [] };
    }),
  }));
}

const lineOf = (matter: Matter, role: MatterRole): MatterLine => ({
  number: matter.number, title: matter.title, role, attorney: personName(matter.attorneyId), isOpen: isOpenOn(matter, today()),
});
