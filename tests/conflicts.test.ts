import { describe, expect, it } from "vitest";
import { findHits, possibleConflicts, readRoles, type FirmRecord } from "@/lib/conflicts";
import type { Party } from "@/lib/types";

const record: FirmRecord = {
  entries: [
    { id: "bw", name: "Bright Water Holdings", kind: "company", aliases: ["BW Leasing"] },
    { id: "kr", name: "Kestrel Row Properties", kind: "company", aliases: [] },
    { id: "far", name: "Kestrel Row Cleaning", kind: "company", aliases: [] },
    { id: "chen", name: "Robert Chen", kind: "person", aliases: [] },
  ],
  relationships: [
    { from: "bw", to: "kr", type: "parent" },
    { from: "kr", to: "far", type: "parent" },
  ],
  matters: [
    { id: "m1", number: "2026-041", title: "Kestrel Row lease", area: "real_estate", attorneyId: "a", openedOn: "2026-03-02", closedOn: null, parties: [{ recordId: "kr", role: "client" }] },
    { id: "m2", number: "2023-114", title: "Old dispute", area: "business", attorneyId: "a", openedOn: "2023-09-11", closedOn: "2024-06-28", parties: [{ recordId: "bw", role: "adverse" }, { recordId: "chen", role: "client" }] },
    { id: "m3", number: "2026-050", title: "Cleaning contract", area: "business", attorneyId: "a", openedOn: "2026-04-02", closedOn: null, parties: [{ recordId: "far", role: "client" }] },
  ],
};
const party = (name: string, role: Party["role"], kind: Party["kind"] = "company"): Party => ({ id: name, name, role, kind });
const search = (parties: Party[], day = "2026-12-18") => findHits(parties, record, () => "Someone", day);

describe("findHits", () => {
  it("reaches a current client through its parent company and puts it first", () => {
    const [first] = search([party("Brightwater LLC", "adverse")]);
    expect(first).toMatchObject({ concern: "high", matterRole: "client", via: { name: "Kestrel Row Properties", label: "Company it owns" } });
  });
  it("walks one step only", () => {
    const numbers = search([party("Brightwater LLC", "adverse")]).map((hit) => hit.matter.number);
    expect(numbers).toEqual(["2026-041", "2023-114"]);
  });
  it("calls a client on a closed matter former, not current", () => {
    const [hit] = search([party("Bob Chen", "adverse", "person")]);
    expect(hit.reading).toContain("former client");
    expect(hit.matter).toMatchObject({ isOpen: false, closedOn: "2024-06-28" });
  });
  it("treats the matter as open on a day before it closed, and ignores matters opened later", () => {
    const hits = search([party("Brightwater LLC", "adverse"), party("Bob Chen", "adverse", "person")], "2024-01-15");
    expect(hits.map((hit) => hit.matter.number)).toEqual(["2023-114", "2023-114"]);
    expect(hits[0]).toMatchObject({ concern: "high", partyName: "Bob Chen" });
  });
  it("finds a party by another name on file and says which name it was", () => {
    expect(search([party("BW Leasing Inc.", "adverse")])[0]).toMatchObject({ recordName: "BW Leasing" });
  });
  it("returns nothing for an unrelated name", () => {
    expect(search([party("Brightway Foods", "adverse")])).toEqual([]);
  });
  it("does not count a former opponent on the same side again as a possible conflict", () => {
    const hits = search([party("Brightwater LLC", "adverse")]);
    expect(possibleConflicts(hits)).toHaveLength(1);
  });
});

describe("readRoles", () => {
  it.each([
    ["adverse", "client", true, "high"],
    ["adverse", "client", false, "review"],
    ["prospect", "adverse", true, "high"],
    ["prospect", "adverse", false, "review"],
    ["prospect", "client", true, "known"],
    ["adverse", "adverse", false, "known"],
    ["witness", "client", true, "review"],
    ["related", "adverse", true, "review"],
  ] as const)("%s in the inquiry, %s on file, open %s: %s", (role, onFile, isOpen, concern) => {
    expect(readRoles(role, onFile, isOpen).concern).toBe(concern);
  });
});
