import type { FirmRecord } from "./conflicts";
import type { Kind, RecordEntry, Relationship } from "./types";

type Tie = { type: Relationship["type"]; /** Whether the name it is read from is stored as `from`. */ isFrom: boolean; label: string; on: Kind; other: Kind };

/** Every connection as it reads from one side: "Bright Water Holdings owns ...". */
export const TIES = {
  spouse: { type: "spouse", isFrom: true, label: "Is married to", on: "person", other: "person" },
  runs: { type: "officer", isFrom: true, label: "Runs", on: "person", other: "company" },
  runBy: { type: "officer", isFrom: false, label: "Is run by", on: "company", other: "person" },
  owns: { type: "parent", isFrom: true, label: "Owns", on: "company", other: "company" },
  ownedBy: { type: "parent", isFrom: false, label: "Is owned by", on: "company", other: "company" },
} as const satisfies Record<string, Tie>;
export type TieName = keyof typeof TIES;
export const TIE_NAMES = Object.keys(TIES) as [TieName, ...TieName[]];

export const tiesFor = (kind: Kind) => TIE_NAMES.filter((name) => TIES[name].on === kind);

export const tieLabel = (type: Relationship["type"], isFrom: boolean) =>
  type === "spouse" ? TIES.spouse.label : Object.values(TIES).find((tie) => tie.type === type && tie.isFrom === isFrom)!.label;

export function relationshipOf(tie: TieName, entryId: string, otherId: string): Relationship {
  const { type, isFrom } = TIES[tie];
  return isFrom ? { from: entryId, to: otherId, type } : { from: otherId, to: entryId, type };
}

/** What stops this connection, in words for the person at the screen. Null when it can be added. */
export function relationshipProblem(tie: TieName, entry: RecordEntry, other: RecordEntry, { relationships }: Pick<FirmRecord, "relationships">): string | null {
  if (entry.id === other.id) return "A name cannot be connected with itself.";
  if (entry.kind !== TIES[tie].on || other.kind !== TIES[tie].other) return "This connection does not fit a person and a company the way they are on file.";
  const link = relationshipOf(tie, entry.id, other.id);
  const known = relationships.filter(({ type }) => type === link.type);
  if (known.some(({ from, to }) => from === link.from && to === link.to)) return "This connection is on file already.";
  if (known.some(({ from, to }) => from === link.to && to === link.from)) {
    return link.type === "spouse" ? "This connection is on file already." : `${other.name} is on file the other way round. Remove that connection first.`;
  }
  return null;
}
