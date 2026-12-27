import { partyNote } from "./party";
import { stopsOf } from "./proof";
import type { Check, Concern, Party } from "./types";

/** One name on the map: what it is called and how it got there. */
export type MapNode = { name: string; note: string };

/** One name from the letter and the way it leads to a matter of ours. Without a match the way is empty. */
export type MapRow = { partyId: string; name: string; note: string; concern: Concern | null; way: MapNode[]; matter: { number: string; attorney: string } | null };

/** Every name in the letter with the most serious way from it to our file. */
export function mapOf(parties: Party[], check: Pick<Check, "hits"> | null): MapRow[] {
  return parties.map(({ id, name, role }) => {
    // The hits come sorted, the most serious first.
    const hit = check?.hits.find(({ partyId }) => partyId === id);
    return {
      partyId: id,
      name,
      note: partyNote(role),
      concern: hit?.concern ?? null,
      way: hit ? stopsOf(hit).map(({ pieces, reason }) => ({ name: pieces.map(({ text }) => text).join(" "), note: reason })) : [],
      matter: hit ? { number: hit.matter.number, attorney: hit.matter.attorney } : null,
    };
  });
}
