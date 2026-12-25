import { formatDate } from "./clock";
import { compareNames, type NameMatch } from "./names";
import type { Concern, Hit, Matter, MatterRole, Party, PartyRole, RecordEntry, Relationship } from "./types";

export type FirmRecord = {
  entries: RecordEntry[];
  relationships: Relationship[];
  matters: Matter[];
};

export const isOpenOn = (matter: Matter, day: string) => !matter.closedOn || matter.closedOn > day;

/**
 * Compares every name in an inquiry with every name on file and follows known relationships one step.
 * It reports what it found. It never says that there is no conflict.
 */
export function findHits(parties: Party[], record: FirmRecord, attorneyName: (id: string) => string, day: string): Hit[] {
  const matters = record.matters.filter((matter) => matter.openedOn <= day);
  const entryById = new Map(record.entries.map((entry) => [entry.id, entry]));
  const hits: Hit[] = [];

  for (const party of parties) {
    for (const entry of record.entries) {
      const match = matchEntry(party, entry);
      if (!match) continue;
      const reached = [{ entry, via: null as Hit["via"] }, ...relatedTo(entry, record.relationships, entryById)];
      for (const { entry: onMatter, via } of reached) {
        for (const matter of matters) {
          const role = matter.parties.find((p) => p.recordId === onMatter.id)?.role;
          if (!role) continue;
          const isOpen = isOpenOn(matter, day);
          const { concern, reading } = readRoles(party.role, role, isOpen, via?.name);
          hits.push({
            id: [party.id, entry.id, onMatter.id, matter.id].join("."),
            partyId: party.id,
            partyName: party.name,
            partyRole: party.role,
            recordId: entry.id,
            recordName: match.alias ?? entry.name,
            match,
            via,
            matter: {
              id: matter.id,
              number: matter.number,
              title: matter.title,
              isOpen,
              openedOn: matter.openedOn,
              closedOn: isOpen ? null : matter.closedOn,
              attorney: attorneyName(matter.attorneyId),
            },
            matterRole: role,
            concern,
            reading,
          });
        }
      }
    }
  }
  return dropRepeats(hits).sort(bySeriousness);
}

/** What a check on this day covers, for the screen and the log. Other names on file count as names too. */
export function sizeOf({ entries, matters }: FirmRecord, day: string) {
  return {
    names: entries.reduce((sum, entry) => sum + 1 + entry.aliases.length, 0),
    matters: matters.filter((matter) => matter.openedOn <= day).length,
  };
}

/** The best match among the main name and the other names on file. */
function matchEntry(party: Party, entry: RecordEntry): NameMatch | null {
  const main = compareNames(party, entry);
  const others = entry.aliases.map((alias) => {
    const match = compareNames(party, { name: alias, kind: entry.kind });
    return match && { ...match, alias };
  });
  return [main, ...others].reduce((best, match) => (match && (!best || match.score > best.score) ? match : best), null);
}

function relatedTo(entry: RecordEntry, relationships: Relationship[], entryById: Map<string, RecordEntry>) {
  return relationships
    .filter((link) => link.from === entry.id || link.to === entry.id)
    .map((link) => {
      const isFrom = link.from === entry.id;
      const other = entryById.get(isFrom ? link.to : link.from)!;
      return { entry: other, via: { recordId: other.id, name: other.name, ...describeRelation(link.type, isFrom) } };
    });
}

/** Describes the related record as seen from the one that matched: `link` is the word on the line between them. */
function describeRelation(type: Relationship["type"], matchedIsFrom: boolean) {
  if (type === "spouse") return { label: "Spouse", link: "spouse" };
  if (type === "parent") return matchedIsFrom ? { label: "Company it owns", link: "owns" } : { label: "Parent company", link: "owned by" };
  return matchedIsFrom ? { label: "Company this person runs", link: "runs" } : { label: "Officer", link: "run by" };
}

/** A party can reach the same matter directly and through a relationship. The direct link says it all. */
function dropRepeats(hits: Hit[]) {
  return hits.filter(
    (hit) => !hit.via || !hits.some((other) => !other.via && other.partyId === hit.partyId && other.matter.id === hit.matter.id),
  );
}

const CONCERN_ORDER: Record<Concern, number> = { high: 0, review: 1, known: 2 };

function bySeriousness(a: Hit, b: Hit) {
  return CONCERN_ORDER[a.concern] - CONCERN_ORDER[b.concern] || b.match.score - a.match.score || a.id.localeCompare(b.id);
}

/**
 * Puts the two roles side by side: what this party is in the inquiry and what they were for the firm.
 * `related` is the name of the person or company on the matter when the link goes through a relationship.
 */
export function readRoles(party: PartyRole, onMatter: MatterRole, isOpen: boolean, related?: string): { concern: Concern; reading: string } {
  const client = `${isOpen ? "current" : "former"} client`;
  if (onMatter === "client") {
    if (party === "adverse") {
      const against = related ? `${related}, a ${client}` : `a ${client}`;
      return { concern: isOpen ? "high" : "review", reading: `This case may put the firm against ${against}.` };
    }
    if (party === "prospect" && !related) return { concern: "known", reading: `This may be a ${client}.` };
    return { concern: "review", reading: `${related ?? "Someone in this inquiry"} may be a ${client}.` };
  }
  if (onMatter === "adverse") {
    if (party === "adverse") return { concern: "known", reading: `The firm may have been against ${related ?? "this party"} before.` };
    const action = isOpen ? "may be acting now" : "may have acted before";
    return { concern: party === "prospect" && isOpen ? "high" : "review", reading: `The firm ${action} against ${related ?? "this party"}.` };
  }
  return { concern: "review", reading: `${related ?? "This name"} may be on another matter. Check how they are involved.` };
}

/** Matches that need an attorney's thought. The rest are people the firm simply knows. */
export const possibleConflicts = (hits: Hit[]) => hits.filter((hit) => hit.concern !== "known");

export function matterLine({ isOpen, closedOn }: Hit["matter"]) {
  return isOpen ? "Open" : `Closed ${formatDate(closedOn!)}`;
}
