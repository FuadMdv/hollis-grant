import { compareNames } from "./names";

type Searchable = { number: string; title: string; parties: { name: string }[] };

/** Finds matters by number, by words of the title, or by a name written in any way the conflict check would catch. */
export function searchMatters<T extends Searchable>(matters: T[], query: string): T[] {
  const words = query.trim().toLowerCase();
  if (!words) return matters;
  const isSameName = (name: string) =>
    (["person", "company"] as const).some((kind) => compareNames({ name: query, kind }, { name, kind }) !== null);
  return matters.filter(
    ({ number, title, parties }) =>
      number.includes(words) ||
      title.toLowerCase().includes(words) ||
      parties.some(({ name }) => name.toLowerCase().includes(words) || isSameName(name)),
  );
}
