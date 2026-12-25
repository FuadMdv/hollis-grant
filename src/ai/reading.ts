import { z } from "zod";
import { plainWord } from "@/lib/normalize";
import { AREAS, FACT_KEYS, PARTY_ROLES, type Area, type Fact, type Party } from "@/lib/types";

/** What the model may answer. It has no field for an opinion about conflicts. */
export const readingSchema = z.object({
  area: z.enum(AREAS).nullable(),
  parties: z.array(z.object({ name: z.string(), kind: z.enum(["person", "company"]), role: z.enum(PARTY_ROLES) })),
  event: z.object({ date: z.string(), quote: z.string() }).nullable(),
  facts: z.array(z.object({ key: z.enum(FACT_KEYS), value: z.string(), quote: z.string() })),
  summary: z.string(),
});
export type Reading = z.infer<typeof readingSchema>;

export type AcceptedReading = {
  area: Area | null;
  parties: Party[];
  eventDate: string | null;
  facts: Fact[];
  summary: string | null;
  /** What was thrown away and why, so a person can look for themselves. */
  leftOut: string[];
};

const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}$]+/gu, " ").trim();

/** The words a summary would use to pass judgement on conflicts or to repeat an order from the email. */
const VERDICT = /conflict|\bclear(ed|ance)?\b|\bwaive/i;

/**
 * Checks an answer against the text it came from. A name, date or fact that is not in the text is left out: a made-up
 * name would send the search after a stranger, and a made-up date would hide a real deadline.
 */
export function acceptReading(reading: Reading, source: { contactName: string; text: string; receivedOn: string }): AcceptedReading {
  const text = squash(`${source.contactName} ${source.text}`);
  const isQuoted = (quote: string) => squash(quote).length > 0 && text.includes(squash(quote));
  const leftOut: string[] = [];

  const parties: Party[] = [];
  for (const party of reading.parties) {
    if (!isQuoted(party.name)) leftOut.push(`${party.name}: this name is not in the text.`);
    else if (!parties.some((known) => plainWord(known.name) === plainWord(party.name))) {
      parties.push({ id: `p${parties.length + 1}`, name: party.name.trim(), kind: party.kind, role: party.role });
    }
  }

  let eventDate: string | null = null;
  if (reading.event) {
    const { date, quote } = reading.event;
    if (z.iso.date().safeParse(date).success && date <= source.receivedOn && isQuoted(quote)) eventDate = date;
    else leftOut.push("The date of the event: it does not match the text.");
  }

  const facts = reading.facts.filter((fact) => {
    if (isQuoted(fact.quote)) return true;
    leftOut.push(`${fact.value}: this is not in the text.`);
    return false;
  });

  const hasVerdict = VERDICT.test(reading.summary);
  if (hasVerdict) leftOut.push("The summary: only an attorney may judge conflicts.");

  return {
    area: reading.area,
    parties,
    eventDate,
    facts: facts.map(({ key, value }) => ({ key, value })),
    summary: hasVerdict ? null : reading.summary.trim() || null,
    leftOut,
  };
}
