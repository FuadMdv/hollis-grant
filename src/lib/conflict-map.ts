import { partyNote } from "./party";
import { stopsOf } from "./proof";
import type { Check, Concern, Hit, Party } from "./types";

/** One name on the map: what it is called and how it got there. */
export type MapNode = { name: string; note: string };

/** One name from the letter and the way it leads to a matter of ours. Without a match the way is empty. */
export type MapRow = { id: string; name: string; note: string; concern: Concern | null; way: MapNode[]; matter: { number: string; attorney: string } | null };

type Checked = Pick<Check, "hits"> | null;

const matchesOf = ({ id }: Party, check: Checked) => check?.hits.filter(({ partyId }) => partyId === id) ?? [];

function rowOf({ id, name, role }: Party, hit?: Hit): MapRow {
  return {
    id: hit ? `${id} ${hit.id}` : id,
    name,
    note: partyNote(role),
    concern: hit?.concern ?? null,
    way: hit ? stopsOf(hit).map(({ pieces, reason }) => ({ name: pieces.map(({ text }) => text).join(" "), note: reason })) : [],
    matter: hit ? { number: hit.matter.number, attorney: hit.matter.attorney } : null,
  };
}

/** Every name in the letter with the most serious way from it to our file. The matches come sorted, the most serious first. */
export const mapOf = (parties: Party[], check: Checked) => parties.map((party) => rowOf(party, matchesOf(party, check)[0]));

/** Every match of every name, for the record. */
export const fullMapOf = (parties: Party[], check: Checked) =>
  parties.flatMap((party) => {
    const hits = matchesOf(party, check);
    return hits.length ? hits.map((hit) => rowOf(party, hit)) : [rowOf(party)];
  });
