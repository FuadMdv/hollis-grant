import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const uuid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const [PARTNER, LEAD, OTHER, PARALEGAL, STRANGER] = [1, 2, 3, 4, 5].map(uuid);
const [INQUIRY, CHECK, MATTER, UNDECIDED] = [11, 12, 13, 14].map(uuid);
const BODY = "They have not paid for the work we did.";

let db: PGlite;

/** Runs one statement as a signed-in person, or as a website visitor when `userId` is null. */
async function run(userId: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [userId ?? ""]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return tx.query(sql);
  });
}

beforeAll(async () => {
  db = new PGlite();
  // The parts of Supabase the migration relies on.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  `);
  await db.exec(readFileSync("supabase/migrations/0001_intake.sql", "utf8"));
  await db.exec(`
    insert into staff values ('${PARTNER}', 'Margaret Hollis', 'partner'), ('${LEAD}', 'Aaron Feld', 'attorney'),
      ('${OTHER}', 'Vikram Rao', 'attorney'), ('${PARALEGAL}', 'Nina Castell', 'paralegal');
    insert into inquiries (id, source, contact_name, body, attorney_id) values
      ('${INQUIRY}', 'email', 'Dana Whitfield', '${BODY}', '${LEAD}'), ('${UNDECIDED}', 'email', 'Liz Navarro', '${BODY}', '${LEAD}');
    insert into matters values ('${MATTER}', '2026-075', 'Dana Whitfield', 'employment', '${LEAD}', '2026-12-18', null);
    insert into conflict_checks (id, inquiry_id, ran_by, parties, names_searched, matters_searched, hits) values ('${CHECK}', '${INQUIRY}', '${PARALEGAL}', '[]', 26, 17, '[]');
  `);
}, 60_000);

const decide = (by: string, extra = "'clear', 'A different person.', null") =>
  `insert into decisions (check_id, decided_by, outcome, reason, consent_from) values ('${CHECK}', '${by}', ${extra})`;

describe("a website visitor", () => {
  it("can send the form", async () => {
    await run(null, `insert into inquiries (source, contact_name, body) values ('website', 'Ivy Marlow', '${BODY}')`);
  });
  it("cannot read anything", async () => {
    for (const table of ["inquiries", "matters", "entries", "decisions", "decision_outcomes"]) {
      await expect(run(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
    }
  });
  it("cannot pretend to be an email the firm took in", async () => {
    await expect(run(null, `insert into inquiries (source, contact_name, body) values ('email', 'Ivy Marlow', '${BODY}')`)).rejects.toThrow(/row-level security/);
  });
});

it("shows nothing to a signed-in user who is not on the staff", async () => {
  expect((await run(STRANGER, "select * from inquiries")).rows).toEqual([]);
  await expect(run(PARALEGAL, "insert into earlier_months values ('2026-01-01', 3, 1)")).rejects.toThrow(/permission denied/);
  expect((await run(STRANGER, "select * from decision_outcomes")).rows).toEqual([]);
});

describe("decisions", () => {
  it("are refused to a paralegal, another attorney, and anyone signing for someone else", async () => {
    await expect(run(PARALEGAL, decide(PARALEGAL))).rejects.toThrow(/row-level security/);
    await expect(run(OTHER, decide(OTHER))).rejects.toThrow(/row-level security/);
    await expect(run(LEAD, decide(PARTNER))).rejects.toThrow(/row-level security/);
  });
  it("need a named consent for a waiver", async () => {
    await expect(run(LEAD, decide(LEAD, "'waive', 'Both sides agreed.', null"))).rejects.toThrow(/check constraint/);
  });
  it("are accepted once from the responsible attorney", async () => {
    await run(LEAD, decide(LEAD));
    await expect(run(PARTNER, decide(PARTNER))).rejects.toThrow(/unique/);
  });
  it("show a paralegal the outcome and not the reason", async () => {
    expect((await run(PARALEGAL, "select * from decisions")).rows).toEqual([]);
    const { rows } = await run(PARALEGAL, "select * from decision_outcomes");
    expect(rows).toMatchObject([{ outcome: "clear" }]);
    expect(rows[0]).not.toHaveProperty("reason");
  });
});

describe("the conflict log", () => {
  it("cannot be changed or deleted by a partner", async () => {
    for (const table of ["decisions", "conflict_checks"]) {
      await expect(run(PARTNER, `delete from ${table}`)).rejects.toThrow(/permission denied/);
    }
    await expect(run(PARTNER, "update decisions set outcome = 'decline'")).rejects.toThrow(/permission denied/);
  });
  it("cannot be changed even by the owner of the database", async () => {
    await expect(db.exec("update decisions set outcome = 'decline'")).rejects.toThrow(/cannot be changed/);
    await expect(db.exec("delete from conflict_checks")).rejects.toThrow(/cannot be changed/);
    await expect(db.exec("truncate decisions")).rejects.toThrow(/cannot be changed/);
  });
});

describe("a matter", () => {
  const open = (inquiry: string) => `update inquiries set matter_id = '${MATTER}' where id = '${inquiry}'`;
  it("cannot be attached before a decision", async () => {
    await expect(run(PARTNER, open(UNDECIDED))).rejects.toThrow(/cleared or waived/);
  });
  it("can be attached after it", async () => {
    await run(PARTNER, open(INQUIRY));
  });
});
