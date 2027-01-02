import { beforeAll, describe, expect, it } from "vitest";
import { endSession, saveAccount, signIn, staffOf } from "@/company/accounts";
import { uuidOf } from "@/company/ids";
import { migrate } from "@/company/migrate";
import { tableState } from "@/company/table-state";
import { addExample, companyTables, exampleTables, loadStaff } from "@/company/tables";
import { heldFor } from "@/lib/case-file";
import { sharedStore, type Db } from "@/lib/shared-state";
import type { Person } from "@/lib/types";
import { createCases } from "@/server/cases";
import { AREA_LEAD, PEOPLE } from "@/server/people";
import { createPeopleRecord } from "@/server/people-record";
import type { Tables } from "@/server/seed";
import { createService } from "@/server/service";
import { createTrust } from "@/server/trust";
import { memoryStore, READS } from "@/server/store";
import { openEmptyDatabase } from "./empty-database";

let db: Db;
let example: Tables;
const state = () => tableState(db, companyTables);
const openStore = () => sharedStore(state(), memoryStore, READS);
const person = (id: string): Person => PEOPLE.find((one) => one.id === uuidOf(id))!;

beforeAll(async () => {
  db = await openEmptyDatabase();
  example = exampleTables();
  await addExample(db);
  await loadStaff(db);
});

describe("the firm's own tables", () => {
  it("get each migration once", async () => {
    expect(await migrate(db, async (sql) => { if (sql.includes("insert into applied_migrations")) throw new Error("ran again"); })).toEqual([]);
  });

  it("give back everything the example put in", async () => {
    const read = await state().read();
    expect(read.matters).toEqual(example.matters);
    expect(read.inquiries).toEqual(example.inquiries.map((one) => ({ ...one, matterId: one.matterId })));
    expect(read.checks).toEqual(example.checks);
    expect(read.decisions).toEqual(example.decisions);
    expect(read.entries).toEqual(example.entries);
    expect(read.earlierMonths).toEqual(example.earlierMonths);
    expect(read.caseFiles.map(heldFor)).toEqual(example.caseFiles.map((file) => expect.closeTo(heldFor(file), 1)));
    expect(read.caseFiles.map(({ time, invoices, deadlines }) => ({ time, invoices, deadlines })))
      .toEqual(example.caseFiles.map(({ time, invoices, deadlines }) => ({ time, invoices, deadlines })));
    expect(read.trust.lines).toHaveLength(example.trust.lines.length);
    expect(read.trust.checks).toHaveLength(1);
  });

  it("know who answers for each area", () => {
    expect(AREA_LEAD).toEqual({ employment: uuidOf("feld"), business: uuidOf("mercer"), real_estate: uuidOf("calloway") });
  });

  it("keep a new name and its connection, and let a partner remove it", async () => {
    const record = createPeopleRecord(openStore());
    const id = uuidOf("corvane");
    await record.change(person("castell"), { do: "connect", id, tie: "runBy", other: { name: "Ilse Brandvold", kind: "person" } });
    await record.change(person("castell"), { do: "add alias", id, alias: "Corvane Haulage" });
    const [link] = (await record.list()).find((item) => item.id === id)!.links;
    expect(await db.query("select name, aliases from entries where id = $1", [id])).toEqual([{ name: "Corvane Logistics Group", aliases: ["Corvane Haulage"] }]);
    expect(link).toMatchObject({ other: "Ilse Brandvold", label: "Is run by" });
    await record.change(person("hollis"), { do: "disconnect", id, from: link.from, to: link.to, type: link.type });
    expect(await db.query("select 1 from relationships where from_id = $1", [link.from])).toEqual([]);
  });

  it("carry a new client from the form to an open matter and the first hours", async () => {
    const [service, cases] = [createService(openStore()), createCases(openStore())];
    const { reference } = await service.receiveForm({
      name: "Orla Tennant", email: "orla@tennant.example", area: "employment", otherSide: [{ name: "Quarrel Freight LLC", kind: "company" }],
      eventDate: null, text: "They let me go a week after I reported the broken brakes.", understands: true, website: "",
    });
    await service.runCheck(person("castell"), reference);
    await service.decide(person("feld"), reference, { outcome: "clear", reason: "Nobody we know is involved.", consentFrom: null });
    const { number } = await service.openMatter(person("feld"), reference);

    const { id } = (await cases.find(person("feld"), number))!;
    await cases.change(person("feld"), id, { do: "send letter" });
    await cases.change(person("feld"), id, { do: "sign letter" });
    await cases.change(person("feld"), id, { do: "deposit" });
    await cases.change(person("feld"), id, { do: "time", on: "2026-12-18", hours: 1.5, note: "First call" });
    const [saved] = await db.query("select sum(hours)::float as hours from case_time where matter_id = $1", [id]);
    expect(saved.hours).toBe(1.5);
  });

  it("keep the clients' money and its signed check, and refuse to change either", async () => {
    const trust = createTrust(openStore());
    const before = await trust.view(person("hollis"));
    expect(before.unexplained).toBe(0);
    for (const line of before.open) {
      await trust.change(person("castell"), line.amount > 0 ? { do: "put on account", lineId: line.id, matterId: line.owner!.id } : { do: "office pays", lineId: line.id });
    }
    await trust.change(person("hollis"), { do: "sign" });
    const { checks, clients } = await trust.view(person("hollis"));
    expect(checks[0]).toMatchObject({ by: "Margaret Hollis", clients });
    await expect(db.query("update case_deposits set amount = amount + 1")).rejects.toThrow(/cannot be changed/);
    await expect(db.query("delete from trust_checks")).rejects.toThrow(/cannot be changed/);
  });

  it("save nothing when a step is refused", async () => {
    const before = await state().read();
    await expect(state().change((data) => { data.inquiries.pop(); throw new Error("refused"); })).rejects.toThrow("refused");
    expect((await state().read()).inquiries).toHaveLength(before.inquiries.length);
  });

  it("lose nothing when two people save at once", async () => {
    const text = "A long enough note from a call about a lease.";
    const added = await Promise.all(["Ann Birch", "Ben Alder", "Cy Rowan"].map((contactName) =>
      createService(openStore()).takeInquiry({ source: "phone", contactName, contactEmail: null, text })));
    expect(new Set(added.map(({ id }) => id)).size).toBe(3);
  });

  it("refuse to rewrite a decision, whoever asks", async () => {
    await expect(state().change((data) => { data.decisions[0] = { ...data.decisions[0], reason: "Something else entirely." }; })).rejects.toThrow(/cannot be changed/);
  });
});

describe("sign-in", () => {
  const PASSWORD = "a long test password";
  const EMAIL = "somebody@company.example";
  let staffId: string;
  beforeAll(async () => {
    staffId = String((await db.query("select id from staff order by name limit 1"))[0].id);
    await saveAccount(db, staffId, "Somebody@Company.example", PASSWORD);
  });

  it("opens a session, keeps only its hash and ends it", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    expect((await staffOf(db, token))?.id).toBe(staffId);
    expect(await db.query("select 1 from sessions where token_hash = $1", [token])).toEqual([]);
    await endSession(db, token);
    expect(await staffOf(db, token)).toBeNull();
  });

  it("answers the same to a wrong password and an unknown email, and refuses a short password", async () => {
    for (const email of [EMAIL, "nobody@company.example"]) await expect(signIn(db, email, "wrong")).rejects.toThrow("The email or the password is wrong.");
    await expect(saveAccount(db, staffId, EMAIL, "short")).rejects.toThrow(/12 characters/);
  });

  it("locks the account after five wrong tries, and a new password opens it and ends old sessions", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    await Promise.allSettled(Array.from({ length: 8 }, () => signIn(db, EMAIL, "wrong")));
    await expect(signIn(db, EMAIL, PASSWORD)).rejects.toThrow(/Too many tries/);
    await saveAccount(db, staffId, EMAIL, PASSWORD);
    expect(await staffOf(db, token)).toBeNull();
    await signIn(db, EMAIL, PASSWORD);
  });
});
