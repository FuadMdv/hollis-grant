import { beforeEach, describe, expect, it } from "vitest";
import { heldFor, newCaseFile, nextInvoice, topUpFor, type CaseFile } from "@/lib/case-file";
import { workingWeeks } from "@/lib/calendar";
import { TODAY } from "@/lib/clock";
import { createCases } from "@/server/cases";
import { PEOPLE, roleOf } from "@/server/people";
import { caseStepSchema } from "@/server/requests";
import { createService } from "@/server/service";
import { createStore, type Store } from "@/server/store";

const [partner, attorney, other, paralegal] = ["hollis", "feld", "rao", "castell"].map((id) => PEOPLE.find((person) => person.id === id)!);
const VEGA = "m-2026-064"; // the letter is out, not signed

let store: Store;
let cases: ReturnType<typeof createCases>;
beforeEach(() => {
  store = createStore();
  cases = createCases(store);
});
const view = async (id: string) => (await cases.list(partner)).find((item) => item.id === id)!;
const dates = async (id: string) => (await cases.deadlines(partner)).filter((deadline) => deadline.matterId === id);
const time = (hours: number) => ({ do: "time", on: TODAY, hours, note: "Call with the client" }) as const;

describe("the next invoice", () => {
  const file = (received: number): CaseFile => ({
    ...newCaseFile("m", "employment"), deposits: [{ id: "p1", on: TODAY, amount: received }],
    time: [
      { id: "t1", on: TODAY, personId: "feld", hours: 2, note: "Draft", invoiceId: null },
      { id: "t2", on: TODAY, personId: "castell", hours: 0.5, note: "Call", invoiceId: null },
      { id: "t3", on: TODAY, personId: "feld", hours: 9, note: "Old", invoiceId: "i1" },
    ],
  });
  it("adds up unbilled hours at each person's rate and takes the deposit first", () => {
    expect(nextInvoice(file(4000), roleOf)).toEqual({ hours: 2.5, amount: 710, fromDeposit: 710, toPay: 0 });
    expect(nextInvoice(file(300), roleOf)).toMatchObject({ fromDeposit: 300, toPay: 410 });
  });
  it("asks for more once less than half of the deposit is left", () => {
    expect(topUpFor(file(2000))).toBe(0);
    expect(topUpFor(file(1999))).toBe(2001);
  });
});

describe("the example cases", () => {
  it("cover every open matter and never hold a negative or overfull deposit", async () => {
    const items = await cases.list(partner);
    const open = (await createService(store).listMatters()).filter((matter) => matter.isOpen);
    expect(items).toHaveLength(open.length);
    expect(items.filter((item) => item.held < 0 || item.held > item.deposit)).toEqual([]);
    expect(items.filter((item) => item.owed).length).toBeGreaterThan(0);
  });
  it("use working days only", async () => {
    const files = await store.caseFiles();
    const days = files.flatMap((file) => [...file.time, ...file.deadlines, ...file.invoices].map(({ on }) => on));
    expect(days.filter((day) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay()))).toEqual([]);
  });
});

describe("starting a matter", () => {
  it("goes letter, signature, deposit, work", async () => {
    await expect(cases.change(attorney, VEGA, time(1))).rejects.toMatchObject({ status: 409 });
    await expect(cases.change(attorney, VEGA, { do: "deposit" })).rejects.toMatchObject({ status: 409 });
    await cases.change(paralegal, VEGA, { do: "sign letter" });
    await cases.change(paralegal, VEGA, { do: "deposit" });
    await expect(cases.change(paralegal, VEGA, { do: "deposit" })).rejects.toMatchObject({ status: 409 });
    await cases.change(attorney, VEGA, time(1.5));
    expect(await view(VEGA)).toMatchObject({ step: "working", held: 4000, next: { amount: 480 } });
  });
  it("begins with a letter that names the client, the rate and the deposit, and a date to confirm", async () => {
    const { number } = await createService(store).openMatter(partner, "HG-1088");
    const item = await view(`m-${number}`);
    expect(item.step).toBe("letter");
    expect(item.letter).toContain(`Dear ${item.client},`);
    expect(item.letter).toContain("deposit of $6,000");
    await expect(cases.change(paralegal, item.id, { do: "send letter" })).rejects.toMatchObject({ status: 403 });
    await cases.change(partner, item.id, { do: "send letter" });
    expect((await view(item.id)).step).toBe("signature");
    expect((await dates(item.id)).map(({ confirmedBy, mayConfirm }) => ({ confirmedBy, mayConfirm }))).toEqual([{ confirmedBy: null, mayConfirm: false }]);
  });
});

describe("billing", () => {
  it("bills every hour once and lets only the one in charge do it", async () => {
    const before = await view("m-2026-061");
    await expect(cases.change(other, before.id, { do: "invoice" })).rejects.toMatchObject({ status: 403 });
    await cases.change(partner, before.id, { do: "invoice" });
    const after = await view(before.id);
    expect(after.held).toBe(before.held - before.next.fromDeposit);
    expect(after.time).toEqual([]);
    await expect(cases.change(partner, before.id, { do: "invoice" })).rejects.toMatchObject({ status: 409 });
  });
  it("closes an unpaid invoice once", async () => {
    const debtor = (await cases.list(partner)).find((item) => item.owed)!;
    const { id } = debtor.invoices.find((invoice) => !invoice.paidOn)!;
    await cases.change(paralegal, debtor.id, { do: "invoice paid", id });
    expect((await view(debtor.id)).owed).toBe(0);
    await expect(cases.change(paralegal, debtor.id, { do: "invoice paid", id })).rejects.toMatchObject({ status: 409 });
  });
  it("keeps the deposit in step with the invoices", async () => {
    for (const file of await store.caseFiles()) expect(heldFor(file)).toBe(file.deposits.reduce((sum, { amount }) => sum + amount, 0) - file.invoices.reduce((sum, invoice) => sum + invoice.fromDeposit, 0));
  });
});

describe("dates", () => {
  it("are confirmed by somebody else, then finished", async () => {
    await cases.change(attorney, VEGA, { do: "deadline", title: "Reply to the agency", on: "2027-01-11" });
    const [{ id }] = await dates(VEGA);
    await expect(cases.change(attorney, VEGA, { do: "confirm deadline", id })).rejects.toMatchObject({ status: 409 });
    await cases.change(paralegal, VEGA, { do: "confirm deadline", id });
    await cases.change(attorney, VEGA, { do: "finish deadline", id });
    expect((await dates(VEGA))[0]).toMatchObject({ confirmedBy: "Nina Castell", doneOn: TODAY });
  });
  it("stand in weeks from Monday to Friday", () => {
    expect(workingWeeks("2026-12-18", 2).map((week) => [week[0], week[4]])).toEqual([["2026-12-14", "2026-12-18"], ["2026-12-21", "2026-12-25"]]);
  });
});

it("refuses hours in the future, dates in the past and unknown matters", async () => {
  expect(caseStepSchema.safeParse({ ...time(1), on: "2026-12-19" }).success).toBe(false);
  expect(caseStepSchema.safeParse({ ...time(0) }).success).toBe(false);
  expect(caseStepSchema.safeParse({ do: "deadline", title: "Mediation", on: "2026-12-17" }).success).toBe(false);
  await expect(cases.change(partner, "m-none", { do: "invoice" })).rejects.toMatchObject({ status: 404 });
  await expect(cases.change(partner, "m-2024-067", { do: "invoice" })).rejects.toMatchObject({ status: 409 });
});
