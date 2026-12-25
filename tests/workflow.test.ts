import { describe, expect, it } from "vitest";
import type { Check, Hit, Party, Person } from "@/lib/types";
import { canDecide, decisionProblem, hasNewHits, stageOf } from "@/lib/workflow";

const parties: Party[] = [
  { id: "1", name: "Dana Whitfield", kind: "person", role: "prospect" },
  { id: "2", name: "Brightwater LLC", kind: "company", role: "adverse" },
];
const hit = { recordId: "bw", matter: { id: "m1" } } as Hit;
const check: Check = { id: "c", inquiryId: "e", ranAt: "", ranBy: "", parties, searched: { names: 1, matters: 1 }, hits: [hit] };

describe("stageOf", () => {
  it("asks for a new check after a name was changed", () => {
    const edited = [parties[0], { ...parties[1], name: "Brightwater Leasing LLC" }];
    expect(stageOf({ parties: edited, matterId: null }, check, { outcome: "clear" })).toBe("unchecked");
  });
  it("does not care about the order of the parties", () => {
    expect(stageOf({ parties: [...parties].reverse(), matterId: null }, check, null)).toBe("waiting");
  });
  it("starts with reading the text", () => {
    expect(stageOf({ parties: [], matterId: null }, null, null)).toBe("unread");
  });
});

describe("hasNewHits", () => {
  it("notices a match that appeared after the check", () => {
    expect(hasNewHits(check, [hit])).toBe(false);
    expect(hasNewHits(check, [hit, { recordId: "bw", matter: { id: "m2" } } as Hit])).toBe(true);
  });
});

describe("canDecide", () => {
  const as = (id: string, role: Person["role"]): Person => ({ id, name: id, role });
  it.each([
    [as("a", "attorney"), true],
    [as("b", "attorney"), false],
    [as("b", "partner"), true],
    [as("a", "paralegal"), false],
  ])("%o", (person, allowed) => expect(canDecide(person, { attorneyId: "a" })).toBe(allowed));
});

describe("decisionProblem", () => {
  it("needs a reason when there is a match", () => {
    expect(decisionProblem({ outcome: "clear", reason: " ok ", consentFrom: null }, check)).toMatch(/reason/);
    expect(decisionProblem({ outcome: "clear", reason: "", consentFrom: null }, { hits: [] })).toBeNull();
  });
  it("needs a name behind every waiver", () => {
    expect(decisionProblem({ outcome: "waive", reason: "Both sides agreed", consentFrom: " " }, check)).toMatch(/consent/);
    expect(decisionProblem({ outcome: "waive", reason: "Both sides agreed", consentFrom: "Dana Whitfield" }, check)).toBeNull();
  });
  it("cannot waive a check without matches", () => {
    expect(decisionProblem({ outcome: "waive", reason: "Nothing found here", consentFrom: "Dana" }, { hits: [] })).toMatch(/no match/);
  });
});
