import { beforeEach, describe, expect, it, vi } from "vitest";
import { TODAY } from "@/lib/clock";
import { newCaseFile } from "@/lib/case-file";
import type { Person } from "@/lib/types";
import { PEOPLE } from "@/server/people";
import { publicFormSchema } from "@/server/requests";
import { createService } from "@/server/service";
import { createStore, type Store } from "@/server/store";

const as = (id: string) => PEOPLE.find((person) => person.id === id) as Person;
const [partner, employmentLead, otherAttorney, paralegal] = [as("hollis"), as("feld"), as("rao"), as("castell")];

const DANA = "HG-1091"; // two possible conflicts, waiting
const OWEN = "HG-1088"; // cleared, no matter yet
const VICTOR = "HG-1093"; // the email that asks to skip the check

let store: Store;
let service: ReturnType<typeof createService>;
beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  store = createStore();
  service = createService(store);
});

const clear = { outcome: "clear", reason: "A different person with the same name.", consentFrom: null } as const;

describe("example data", () => {
  it("uses working days only", async () => {
    const { matters } = await store.record();
    const inquiries = await store.inquiries();
    const days = [...matters.flatMap((m) => [m.openedOn, m.closedOn ?? m.openedOn]), ...inquiries.map((e) => e.receivedAt.slice(0, 10))];
    expect(days.filter((day) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay()))).toEqual([]);
  });
  it("shows the matches the story is built on", async () => {
    const { check } = await service.getInquiry(partner, DANA);
    expect(check!.hits.map((hit) => [hit.recordName, hit.matter.number, hit.concern])).toEqual([
      ["Bright Water Holdings", "2026-041", "high"],
      ["Robert Chen", "2024-067", "review"],
      ["Bright Water Holdings", "2023-114", "known"],
    ]);
  });
  it("explains every past waiver and match by a real hit", async () => {
    const rows = await service.listLog(partner);
    expect(rows.filter((row) => row.decision?.outcome === "waive").every((row) => row.possible > 0)).toBe(true);
    expect(rows.filter((row) => /no match/i.test(row.decision?.reason ?? "")).every((row) => row.names.every(({ matches }) => !matches.length))).toBe(true);
  });
  it("counts the time to a decision, and up to now while nobody has decided", async () => {
    const rows = await service.listLog(partner);
    const minutesFor = (id: string) => rows.find((row) => row.inquiryId === id)!.minutesToDecide;
    expect(minutesFor("HG-1085")).toBe(105);
    expect(minutesFor(DANA)).toBe(86);
  });
});

describe("deciding", () => {
  it("is refused to a paralegal and to another attorney", async () => {
    await expect(service.decide(paralegal, DANA, clear)).rejects.toMatchObject({ status: 403 });
    await expect(service.decide(otherAttorney, DANA, clear)).rejects.toMatchObject({ status: 403 });
  });
  it("is recorded once", async () => {
    await service.decide(employmentLead, DANA, clear);
    await expect(service.decide(partner, DANA, clear)).rejects.toMatchObject({ status: 409 });
    expect((await service.getInquiry(partner, DANA)).stage).toBe("cleared");
  });
  it("needs a new check after a name was changed", async () => {
    const { parties, facts, summary, eventDate } = await service.getInquiry(partner, DANA);
    const renamed = parties.map((p) => (p.name === "Bob Chen" ? { ...p, name: "Bob Chan" } : p));
    await service.saveParties(DANA, { area: "employment", eventDate, facts, summary, parties: renamed });
    await expect(service.decide(partner, DANA, clear)).rejects.toMatchObject({ status: 409 });
    await service.runCheck(paralegal, DANA);
    expect((await service.getInquiry(partner, DANA)).check!.hits.some((hit) => hit.partyName === "Bob Chan")).toBe(false);
  });
});

describe("opening a matter", () => {
  it("is impossible before the check is decided", async () => {
    await expect(service.openMatter(partner, DANA)).rejects.toMatchObject({ status: 409 });
    await expect(service.openMatter(partner, VICTOR)).rejects.toMatchObject({ status: 409 });
  });
  it("puts the parties on file, so the next check finds them", async () => {
    const { number } = await service.openMatter(partner, OWEN);
    expect(number).toBe("2026-065");
    const { id } = await service.takeInquiry({ source: "phone", contactName: "Quillby Print Shop", contactEmail: null, text: "Asks for help with a customer who did not pay." });
    await service.saveParties(id, { area: "business", eventDate: null, facts: [], summary: null, parties: [{ name: "Quillby Print", kind: "company", role: "prospect" }] });
    await service.runCheck(paralegal, id);
    expect((await service.getInquiry(partner, id)).check!.hits[0]).toMatchObject({ concern: "high", matter: { number } });
  });
  it("stops when the firm took on the other side after the check", async () => {
    const entry = { id: "new", name: "Quillby Print Shop", kind: "company" as const, aliases: [] };
    const matter = { id: "m-new", number: "2026-080", title: "New", area: "business" as const, attorneyId: "rao", openedOn: TODAY, closedOn: null, parties: [{ recordId: "new", role: "client" as const }] };
    await store.addMatter(matter, [entry], VICTOR, newCaseFile(matter.id, matter.area));
    await expect(service.openMatter(partner, OWEN)).rejects.toMatchObject({ status: 409 });
  });
});

describe("what each role receives", () => {
  it("keeps the attorney's reasoning from a paralegal", async () => {
    expect((await service.getInquiry(paralegal, "HG-1087")).decision).toMatchObject({ outcome: "waive", reason: null, consentFrom: null });
    expect((await service.getInquiry(employmentLead, "HG-1087")).decision!.reason).toContain("handbook");
  });
  it("opens the log to attorneys and the export to partners", async () => {
    await expect(service.listLog(paralegal)).rejects.toMatchObject({ status: 403 });
    await expect(service.exportLog(employmentLead)).rejects.toMatchObject({ status: 403 });
    const lines = (await service.exportLog(partner)).trim().split("\r\n");
    expect(lines).toHaveLength((await store.checks()).length + 1);
  });
});

describe("the conflict log", () => {
  it("keeps the old check when a new one is run", async () => {
    const before = await service.listLog(partner);
    await service.runCheck(paralegal, DANA);
    const after = await service.listLog(partner);
    expect(after.slice(1)).toEqual(before);
  });
  it("cannot be changed in place", async () => {
    await service.runCheck(paralegal, DANA);
    const last = (await store.checks()).at(-1)!;
    expect(() => Object.assign(last, { ranBy: "someone else" })).toThrow();
  });
});

describe("the public form", () => {
  const form = {
    name: "Ivy Marlow", email: "ivy@post.example", area: "business", otherSide: [{ name: "Corvane Logistics", kind: "company" }],
    eventDate: null, text: "They have not paid for the work we did.", understands: true, website: "",
  };
  it("answers with a reference and nothing about a match", async () => {
    const answer = await service.receiveForm(publicFormSchema.parse(form));
    expect(answer).toEqual({ reference: "HG-1095" });
  });
  it.each([
    ["no consent", { understands: false }],
    ["a filled hidden field", { website: "http://spam.example" }],
    ["a date in the future", { eventDate: "2027-01-04" }],
    ["nobody on the other side", { otherSide: [] }],
  ])("refuses %s", (_, change) => expect(publicFormSchema.safeParse({ ...form, ...change }).success).toBe(false));
});

describe("reading without an API key", () => {
  it("offers the saved example for an example text only", async () => {
    expect((await service.proposeParties(VICTOR)).parties).toHaveLength(3);
    await expect(service.proposeParties("HG-1092")).rejects.toMatchObject({ status: 409 });
  });
});
