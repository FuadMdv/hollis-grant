import { describe, expect, it } from "vitest";
import { SAVED_READINGS } from "@/ai/saved-readings";
import { acceptReading } from "@/ai/reading";
import { TODAY } from "@/lib/clock";
import { findHits } from "@/lib/conflicts";
import { stopsOf } from "@/lib/proof";
import { buildSeed } from "@/server/seed";
import { buildArchive } from "@/server/seed-archive";

const seed = buildSeed();

describe("the archive of older matters", () => {
  const archive = buildArchive([]);
  it("never matches a name from an inquiry", () => {
    const read = seed.inquiries.flatMap(({ id, contactName, text, receivedAt, parties }) =>
      parties.length || !SAVED_READINGS[id] ? parties : acceptReading(SAVED_READINGS[id], { contactName, text, receivedOn: receivedAt.slice(0, 10) }).parties,
    );
    const hits = findHits(read, { ...archive, relationships: [] }, () => "", TODAY);
    expect(hits.map((hit) => `${hit.partyName} is ${hit.recordName}`)).toEqual([]);
  });
  it("has no name and no number twice", () => {
    const names = seed.entries.map(({ name }) => name);
    const archived = new Set(archive.entries.map(({ name }) => name));
    expect(archived.size).toBe(archive.entries.length);
    expect(names.length).toBeGreaterThan(300);
    expect(new Set(seed.matters.map(({ number }) => number)).size).toBe(seed.matters.length);
  });
  it("opens matters in the order of their numbers", () => {
    const sorted = [...seed.matters].sort((a, b) => a.number.localeCompare(b.number));
    expect(sorted.every((matter, i) => !i || matter.openedOn >= sorted[i - 1].openedOn)).toBe(true);
  });
});

describe("the way of a match", () => {
  const wayOf = (inquiryId: string) => stopsOf(seed.checks.find((check) => check.inquiryId === inquiryId)!.hits[0]).map(({ nameId }) => nameId);
  it("leads from the matched name to whoever is on our matter", () => {
    expect(wayOf("HG-1091")).toEqual(["bright-water", "kestrel-row"]);
    expect(wayOf("HG-1090")).toEqual(["elizabeth-navarro", "daniel-navarro"]);
  });
});
