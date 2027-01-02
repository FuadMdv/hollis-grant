import { beforeEach, describe, expect, it } from "vitest";
import { heldFor, newCaseFile, type CaseFile } from "@/lib/case-file";
import { TODAY } from "@/lib/clock";
import { compare, readStatement, type BankLine, type Trust } from "@/lib/trust";
import { createCases } from "@/server/cases";
import { PEOPLE } from "@/server/people";
import { trustStepSchema, type TrustStepInput } from "@/server/requests";
import { createStore, type Store } from "@/server/store";
import { createTrust } from "@/server/trust";

const [partner, attorney, paralegal] = ["hollis", "feld", "castell"].map((id) => PEOPLE.find((person) => person.id === id)!);

const file = (matterId: string, deposits: [string, number][], invoices: [string, number][] = []): CaseFile => ({
  ...newCaseFile(matterId, "employment"),
  deposits: deposits.map(([on, amount], i) => ({ id: `p${i + 1}`, on, amount })),
  invoices: invoices.map(([on, fromDeposit], i) => ({ id: `i${i + 1}`, on, hours: 1, amount: fromDeposit, fromDeposit, paidOn: on })),
});
const line = (id: string, on: string, amount: number, text = ""): BankLine => ({ id, on, amount, text, repaid: null });
const trustOf = (lines: BankLine[], opening = 0): Trust => ({ opening, lines, checks: [] });

describe("the bank against our accounts", () => {
  it("pairs a line with the same amount that came a few days later", () => {
    const result = compare(trustOf([line("b1", "2026-12-04", 4000), line("b2", "2026-12-11", -710)]), [file("m", [["2026-12-02", 4000]], [["2026-12-10", 710]])]);
    expect(result).toMatchObject({ bank: 3290, clients: 3290, open: [], onTheWay: [], unexplained: 0 });
    expect(result.pairs.map(({ line, movement }) => [line.id, movement.what])).toEqual([["b1", "deposit"], ["b2", "invoice"]]);
  });
  it("keeps apart what only one side knows", () => {
    const result = compare(trustOf([line("b1", "2026-12-04", 500)]), [file("m", [["2026-12-16", 900]])]);
    expect(result).toMatchObject({ bank: 500, clients: 900, unexplained: 0 });
    expect([result.open.map(({ id }) => id), result.onTheWay.map(({ amount }) => amount)]).toEqual([["b1"], [900]]);
  });
  it("does not pair across weeks, and uses each movement once", () => {
    const old = compare(trustOf([line("b1", "2026-12-16", 900)]), [file("m", [["2026-11-20", 900]])]);
    expect(old.open).toHaveLength(1);
    const twice = compare(trustOf([line("b1", "2026-12-16", 900), line("b2", "2026-12-16", 900)]), [file("m", [["2026-12-15", 900]])]);
    expect([twice.pairs.length, twice.open.length]).toEqual([1, 1]);
  });
  it("gives equal amounts to the client the line names", () => {
    const files = [file("anna", [["2026-12-15", 900]]), file("ben", [["2026-12-15", 900]])];
    const { pairs } = compare(trustOf([line("b1", "2026-12-16", 900), line("b2", "2026-12-16", 900, "anna")]), files, ({ text }, { matterId }) => text === matterId);
    expect(pairs.find(({ line }) => line.id === "b2")!.movement.matterId).toBe("anna");
  });
  it("counts in cents", () => {
    const { bank, unexplained } = compare(trustOf([line("b1", "2026-12-16", 0.1), line("b2", "2026-12-16", 0.2)]), []);
    expect([bank, unexplained]).toEqual([0.3, 0]);
  });
  it("says when the first balances do not agree", () => {
    expect(compare(trustOf([], 250), []).unexplained).toBe(250);
  });
});

describe("the statement as text", () => {
  it("reads commas, tabs, quotes and amounts in dollars", () => {
    expect(readStatement('12/17/2026, 4000.00, Wire, O. Hartnell\n\n"12/18/2026","-1,250.50","Transfer"\n1/5/2026\t$20\tCheck')).toEqual({ lines: [
      { on: "2026-12-17", amount: 4000, text: "Wire, O. Hartnell" }, { on: "2026-12-18", amount: -1250.5, text: "Transfer" }, { on: "2026-01-05", amount: 20, text: "Check" },
    ] });
  });
  it("names the line it cannot read", () => {
    for (const bad of ["Date, Amount, Text", "02/30/2026, 10, Check", "12/17/2026, ten, Check", "12/17/2026, 0, Check", "12/17/2026, 10"]) expect(readStatement(`12/17/2026, 5, Check\n${bad}`)).toEqual({ badLine: 2 });
  });
  it("cannot hold a day in the future", () => {
    expect(trustStepSchema.safeParse({ do: "add lines", lines: [{ on: "2026-12-19", amount: 5, text: "Check" }] }).success).toBe(false);
  });
});

describe("the clients' money of the example", () => {
  let store: Store;
  let trust: ReturnType<typeof createTrust>;
  beforeEach(() => {
    store = createStore();
    trust = createTrust(store);
  });
  const view = () => trust.view(partner);
  const take = (step: TrustStepInput, person = partner) => trust.change(person, step);
  const open = async (text: RegExp) => (await view()).open.find((line) => text.test(line.text))!;

  it("is explained down to the cent: two open lines and one check on the way", async () => {
    const { bank, clients, open, onTheWay, unexplained } = await view();
    expect(open.map(({ text, amount, owner }) => [text, amount, owner?.client ?? null])).toEqual([["Wire from O. Hartnell", 4000, "Olive Hartnell"], ["Monthly service fee", -15, null]]);
    expect(onTheWay.map(({ client, amount }) => [client, amount])).toEqual([["Kestrel Row Properties", 2000]]);
    expect(unexplained).toBe(0);
    expect(bank - 4000 + 15 + 2000).toBe(clients);
  });
  it("adds up to what each client has left", async () => {
    const { clients, accounts } = await view();
    expect(accounts.reduce((sum, { held }) => sum + held, 0)).toBe(clients);
    for (const { held, lines } of accounts) expect(lines.at(-1)?.left ?? 0).toBe(held);
    expect((await store.caseFiles()).every((file) => heldFor(file) >= 0)).toBe(true);
  });
  it("gives a deposit to its client, and the work can start", async () => {
    const wire = await open(/Hartnell/);
    await expect(take({ do: "put on account", lineId: wire.id, matterId: "m-none" })).rejects.toMatchObject({ status: 404 });
    await take({ do: "put on account", lineId: wire.id, matterId: wire.owner!.id }, paralegal);
    expect(await createCases(store).find(attorney, "2026-063")).toMatchObject({ step: "working", held: 4000 });
    expect(await open(/Hartnell/)).toBeUndefined();
    await expect(take({ do: "put on account", lineId: wire.id, matterId: wire.owner!.id })).rejects.toMatchObject({ status: 409 });
  });
  it("lets the office pay a bank fee, never a client", async () => {
    const [fee, wire] = [await open(/fee/), await open(/Hartnell/)];
    await expect(take({ do: "put on account", lineId: fee.id, matterId: "m-2026-063" })).rejects.toMatchObject({ status: 409 });
    await expect(take({ do: "office pays", lineId: wire.id })).rejects.toMatchObject({ status: 409 });
    await take({ do: "office pays", lineId: fee.id });
    const { onTheWay, unexplained } = await view();
    expect(onTheWay.map(({ amount }) => amount)).toContain(15);
    expect(unexplained).toBe(0);
    await take({ do: "add lines", lines: [{ on: TODAY, amount: 15, text: "From the office" }] });
    expect((await view()).onTheWay.map(({ amount }) => amount)).not.toContain(15);
  });
  it("is signed once a day by a partner, after every answer", async () => {
    await expect(take({ do: "sign" }, attorney)).rejects.toMatchObject({ status: 403 });
    await expect(take({ do: "sign" })).rejects.toMatchObject({ status: 409 });
    await take({ do: "put on account", lineId: (await open(/Hartnell/)).id, matterId: "m-2026-063" });
    await take({ do: "office pays", lineId: (await open(/fee/)).id });
    await take({ do: "sign" });
    const { checks, clients } = await view();
    expect(checks[0]).toMatchObject({ on: TODAY, by: "Margaret Hollis", clients });
    await expect(take({ do: "sign" })).rejects.toMatchObject({ status: 409 });
  });
  it("adds a list twice without doubling it, but keeps two equal lines of one list", async () => {
    const lines = [1, 2].map(() => ({ on: TODAY, amount: 50, text: "Check" }));
    const before = (await store.trust()).lines.length;
    await take({ do: "add lines", lines });
    await take({ do: "add lines", lines });
    expect((await store.trust()).lines).toHaveLength(before + 2);
  });
});
