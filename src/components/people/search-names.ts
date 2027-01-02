import { compareNames } from "@/lib/names";
import type { RecordView } from "@/server/people-record";

const KINDS = ["person", "company"] as const;

/** Names that contain the words, and names the conflict check would take for the same. The closest come first. */
export function searchNames(names: RecordView[], query: string): RecordView[] {
  const words = query.trim().toLowerCase();
  const scoreOf = ({ name, kind, aliases }: RecordView) =>
    Math.max(...[name, ...aliases].map((one) => {
      const alike = Math.max(...KINDS.map((queryKind) => compareNames({ name: query.trim(), kind: queryKind }, { name: one, kind })?.score ?? 0));
      return Math.max(alike, one.toLowerCase().startsWith(words) ? 75 : one.toLowerCase().includes(words) ? 60 : 0);
    }));
  return names
    .map((item) => ({ item, score: scoreOf(item) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .map(({ item }) => item);
}
