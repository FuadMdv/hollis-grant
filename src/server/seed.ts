import { acceptReading } from "@/ai/reading";
import { SAVED_READINGS } from "@/ai/saved-readings";
import type { CaseFile } from "@/lib/case-file";
import { TODAY } from "@/lib/clock";
import { findHits, isOpenOn, sizeOf } from "@/lib/conflicts";
import { matterFromInquiry, nextMatterNumber } from "@/lib/matters";
import type { Trust } from "@/lib/trust";
import type { MonthCount } from "@/lib/intake-months";
import type { Check, Decision, Inquiry, Matter, RecordEntry, Relationship } from "@/lib/types";
import { AREA_LEAD, personName } from "./people";
import { EARLIER_MONTHS } from "./seed-history";
import { INQUIRY_SEEDS, type InquirySeed } from "./seed-inquiries";
import { buildArchive } from "./seed-archive";
import { buildCaseFiles } from "./seed-cases";
import { buildTrust } from "./seed-trust";
import { ENTRIES, MATTERS, RELATIONSHIPS } from "./seed-record";

export type Tables = {
  entries: RecordEntry[];
  relationships: Relationship[];
  matters: Matter[];
  inquiries: Inquiry[];
  checks: Check[];
  decisions: Decision[];
  earlierMonths: MonthCount[];
  caseFiles: CaseFile[];
  trust: Trust;
};

/** Plays the last month through the real rules, so every check in the example data is one the code would produce. */
export function buildSeed(): Tables {
  const archive = buildArchive(MATTERS.map(({ number }) => number));
  const tables: Tables = {
    entries: [...archive.entries, ...ENTRIES], relationships: [...RELATIONSHIPS], matters: [...archive.matters, ...MATTERS], inquiries: [], checks: [], decisions: [],
    earlierMonths: EARLIER_MONTHS, caseFiles: [], trust: { opening: 0, lines: [], checks: [] },
  };

  for (const seed of INQUIRY_SEEDS) {
    const inquiry = inquiryFrom(seed);
    tables.inquiries.push(inquiry);

    if (seed.check) {
      const checkId = `check-${tables.checks.length + 1}`;
      const day = seed.check.at.slice(0, 10);
      tables.checks.push({
        id: checkId,
        inquiryId: seed.id,
        ranAt: seed.check.at,
        ranBy: seed.check.by,
        parties: inquiry.parties,
        searched: sizeOf(tables, day),
        hits: findHits(inquiry.parties, tables, personName, day),
      });
      if (seed.decision) {
        const { at, by, outcome, reason, consentFrom = null } = seed.decision;
        tables.decisions.push({ id: `decision-${tables.decisions.length + 1}`, checkId, outcome, decidedAt: at, decidedBy: by, reason, consentFrom });
      }
    }
    if (seed.openedOn) {
      const { matter, entries } = matterFromInquiry(inquiry, nextMatterNumber(tables.matters, seed.openedOn), seed.openedOn);
      tables.matters.push(matter);
      tables.entries.push(...entries);
      inquiry.matterId = matter.id;
    }
  }
  tables.caseFiles = buildCaseFiles(tables.matters.filter((matter) => isOpenOn(matter, TODAY)));
  tables.trust = buildTrust(tables.caseFiles, tables.matters, tables.entries);
  return tables;
}

function inquiryFrom(seed: InquirySeed): Inquiry {
  const { id, receivedAt, source, contactName, contactEmail = null, text } = seed;
  const blank: Inquiry = {
    id, receivedAt, source, contactName, contactEmail, text,
    area: null, eventDate: null, parties: [], facts: [], summary: null, attorneyId: null, matterId: null,
  };
  if (seed.fromForm) {
    const { area, eventDate, parties } = seed.fromForm;
    return {
      ...blank, area, eventDate, attorneyId: AREA_LEAD[area],
      parties: parties.map(([name, kind, role], i) => ({ id: `p${i + 1}`, name, kind, role })),
    };
  }
  if (!seed.isRead) return blank;
  const { area, eventDate, parties, facts, summary } = acceptReading(SAVED_READINGS[id], { contactName, text, receivedOn: receivedAt.slice(0, 10) });
  return { ...blank, area, eventDate, parties, facts, summary, attorneyId: area && AREA_LEAD[area] };
}
