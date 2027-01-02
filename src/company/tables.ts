import type { Db } from "@/lib/shared-state";
import { TIME_ZONE, TODAY, today } from "@/lib/clock";
import type { CaseFile } from "@/lib/case-file";
import type { Area, Matter, Person } from "@/lib/types";
import { AREA_LEAD, PEOPLE, setPeople } from "@/server/people";
import { buildSeed, type Tables } from "@/server/seed";
import { moveDates, withTableIds } from "./example";
import { uuidOf, uuidOrNull } from "./ids";
import { fillTables, insertRows, type CompanyTables, type Row } from "./table-state";

/** "2026-12-18T10:30:00-06:00" from Postgres is "2026-12-18T10:30:00" on the wall of the office. */
const onTheWall = (time: unknown) => String(time).slice(0, 19);

/** The parts of a case file that are lists have a table each. */
const listOf = (name: string, rows: (file: CaseFile) => Row[]) => ({
  name,
  key: ["matter_id", "id"],
  rows: ({ caseFiles }: Tables) => caseFiles.flatMap((file) => rows(file).map((row) => ({ matter_id: uuidOf(file.matterId), ...row }))),
});

/** How the firm's data lies in the tables of supabase/migrations. */
export const companyTables: CompanyTables<Tables> = {
  timeZone: TIME_ZONE,
  tables: [
    { name: "entries", key: ["id"], rows: ({ entries }) => entries.map((entry) => ({ ...entry, id: uuidOf(entry.id) })) },
    {
      name: "relationships", key: ["from_id", "to_id", "type"],
      rows: ({ relationships }) => relationships.map(({ from, to, type }) => ({ from_id: uuidOf(from), to_id: uuidOf(to), type })),
    },
    {
      name: "matters", key: ["id"],
      rows: ({ matters }) => matters.map(({ id, number, title, area, attorneyId, openedOn, closedOn }) => ({
        id: uuidOf(id), number, title, area, attorney_id: uuidOf(attorneyId), opened_on: openedOn, closed_on: closedOn,
      })),
    },
    {
      name: "matter_parties", key: ["matter_id", "entry_id"],
      rows: ({ matters }) => matters.flatMap(({ id, parties }) => parties.map(({ recordId, role }) => ({ matter_id: uuidOf(id), entry_id: uuidOf(recordId), role }))),
    },
    // Checks point to inquiries, and an inquiry gets its matter only after the check, so the order here matters.
    {
      name: "inquiries", key: ["reference"],
      rows: ({ inquiries }) => inquiries.map((inquiry) => ({
        id: uuidOf(inquiry.id), reference: Number(inquiry.id.slice(3)), received_at: inquiry.receivedAt, source: inquiry.source,
        contact_name: inquiry.contactName, contact_email: inquiry.contactEmail, body: inquiry.text, area: inquiry.area, event_date: inquiry.eventDate,
        parties: inquiry.parties, facts: inquiry.facts, summary: inquiry.summary, attorney_id: uuidOrNull(inquiry.attorneyId), matter_id: uuidOrNull(inquiry.matterId),
      })),
    },
    { name: "earlier_months", key: ["month"], rows: ({ earlierMonths }) => earlierMonths.map((count) => ({ ...count, month: `${count.month}-01` })) },
    {
      name: "conflict_checks", key: ["id"],
      rows: ({ checks }) => checks.map(({ id, inquiryId, ranAt, ranBy, parties, searched, hits }) => ({
        id: uuidOf(id), inquiry_id: uuidOf(inquiryId), ran_at: ranAt, ran_by: uuidOf(ranBy), parties,
        names_searched: searched.names, matters_searched: searched.matters, hits,
      })),
    },
    {
      name: "decisions", key: ["id"],
      rows: ({ decisions }) => decisions.map(({ id, checkId, outcome, decidedAt, decidedBy, reason, consentFrom }) => ({
        id: uuidOf(id), check_id: uuidOf(checkId), outcome, decided_at: decidedAt, decided_by: uuidOf(decidedBy), reason, consent_from: consentFrom,
      })),
    },
    {
      name: "case_files", key: ["matter_id"],
      rows: ({ caseFiles }) => caseFiles.map((file) => ({
        matter_id: uuidOf(file.matterId), deposit: file.deposit, letter_sent_on: file.letterSentOn, letter_signed_on: file.letterSignedOn,
      })),
    },
    listOf("case_deposits", ({ deposits }) => deposits.map(({ id, on, amount, carried = false }) => ({ id, received_on: on, amount, carried }))),
    listOf("case_invoices", ({ invoices }) => invoices.map(({ id, on, hours, amount, fromDeposit, paidOn }) => ({
      id, invoiced_on: on, hours, amount, from_deposit: fromDeposit, paid_on: paidOn,
    }))),
    listOf("case_time", ({ time }) => time.map(({ id, on, personId, hours, note, invoiceId }) => ({
      id, worked_on: on, staff_id: uuidOf(personId), hours, note, invoice_id: invoiceId,
    }))),
    listOf("case_deadlines", ({ deadlines }) => deadlines.map(({ id, title, on, addedBy, confirmedBy, doneOn }) => ({
      id, title, due_on: on, added_by: uuidOf(addedBy), confirmed_by: uuidOrNull(confirmedBy), done_on: doneOn,
    }))),
    { name: "trust_account", key: ["only_one"], rows: ({ trust }) => [{ only_one: true, opening: trust.opening }] },
    {
      name: "bank_lines", key: ["id"],
      rows: ({ trust }) => trust.lines.map(({ id, on, amount, text, repaid }) => ({ id, booked_on: on, amount, text, repaid_on: repaid && repaid.on, repaid_by: repaid && uuidOf(repaid.by) })),
    },
    { name: "trust_checks", key: ["checked_on"], rows: ({ trust }) => trust.checks.map(({ on, by, bank, clients }) => ({ checked_on: on, signed_by: uuidOf(by), bank, clients })) },
  ],

  open(rows) {
    const reference = new Map(rows.inquiries.map((row) => [row.id, `HG-${row.reference}`]));
    const partiesOf = Map.groupBy(rows.matter_parties, (row) => row.matter_id);
    const ofMatter = (table: string, id: unknown) => rows[table].filter((row) => row.matter_id === id);
    return {
      entries: rows.entries as Tables["entries"],
      relationships: rows.relationships.map(({ from_id, to_id, type }) => ({ from: from_id, to: to_id, type })) as Tables["relationships"],
      matters: rows.matters.map((row) => ({
        id: row.id, number: row.number, title: row.title, area: row.area, attorneyId: row.attorney_id, openedOn: row.opened_on, closedOn: row.closed_on,
        parties: (partiesOf.get(row.id) ?? []).map(({ entry_id, role }) => ({ recordId: entry_id, role })),
      })) as Matter[],
      inquiries: rows.inquiries.map((row) => ({
        id: `HG-${row.reference}`, receivedAt: onTheWall(row.received_at), source: row.source, contactName: row.contact_name, contactEmail: row.contact_email,
        text: row.body, area: row.area, eventDate: row.event_date, parties: row.parties, facts: row.facts, summary: row.summary,
        attorneyId: row.attorney_id, matterId: row.matter_id,
      })) as Tables["inquiries"],
      earlierMonths: rows.earlier_months.map((row) => ({ ...row, month: String(row.month).slice(0, 7) })) as Tables["earlierMonths"],
      checks: rows.conflict_checks.map((row) => ({
        id: row.id, inquiryId: reference.get(row.inquiry_id), ranAt: onTheWall(row.ran_at), ranBy: row.ran_by, parties: row.parties,
        searched: { names: row.names_searched, matters: row.matters_searched }, hits: row.hits,
      })) as Tables["checks"],
      decisions: rows.decisions.map((row) => ({
        id: row.id, checkId: row.check_id, outcome: row.outcome, decidedAt: onTheWall(row.decided_at), decidedBy: row.decided_by, reason: row.reason, consentFrom: row.consent_from,
      })) as Tables["decisions"],
      caseFiles: rows.case_files.map((row) => ({
        matterId: row.matter_id, deposit: row.deposit, letterSentOn: row.letter_sent_on, letterSignedOn: row.letter_signed_on,
        deposits: ofMatter("case_deposits", row.matter_id).map((entry) => ({ id: entry.id, on: entry.received_on, amount: entry.amount, ...(entry.carried ? { carried: true } : {}) })),
        time: ofMatter("case_time", row.matter_id).map((entry) => ({
          id: entry.id, on: entry.worked_on, personId: entry.staff_id, hours: entry.hours, note: entry.note, invoiceId: entry.invoice_id,
        })),
        invoices: ofMatter("case_invoices", row.matter_id).map((entry) => ({
          id: entry.id, on: entry.invoiced_on, hours: entry.hours, amount: entry.amount, fromDeposit: entry.from_deposit, paidOn: entry.paid_on,
        })),
        deadlines: ofMatter("case_deadlines", row.matter_id).map((entry) => ({
          id: entry.id, title: entry.title, on: entry.due_on, addedBy: entry.added_by, confirmedBy: entry.confirmed_by, doneOn: entry.done_on,
        })),
      })) as CaseFile[],
      trust: {
        opening: Number(rows.trust_account[0].opening),
        lines: rows.bank_lines.map((row) => ({
          id: row.id, on: row.booked_on, amount: row.amount, text: row.text, repaid: row.repaid_on ? { on: row.repaid_on, by: row.repaid_by } : null,
        })),
        checks: rows.trust_checks.map((row) => ({ on: row.checked_on, by: row.signed_by, bank: row.bank, clients: row.clients })),
      } as Tables["trust"],
    };
  },
};

/** The staff and the attorney who answers for each area. */
export async function loadStaff(db: Db) {
  const rows = await db.query("select id, name, role::text as role, leads_area::text as leads from staff order by name");
  setPeople(rows as (Person & { leads: Area | null })[]);
}

/** The example with the ids of the tables. */
export function exampleTables(): Tables {
  const seed = buildSeed();
  return withTableIds(seed, [...PEOPLE, ...seed.entries, ...seed.matters, ...seed.checks, ...seed.decisions].map(({ id }) => id));
}

export async function addExample(db: Db) {
  const leads = Object.entries(AREA_LEAD);
  const staff = PEOPLE.map(({ id, name, role }) => ({ id: uuidOf(id), name, role, leads_area: leads.find(([, leader]) => leader === id)?.[0] ?? null }));
  const example = moveDates(exampleTables(), TODAY, today());
  await insertRows(db.query, "staff", staff);
  // The migration made the one row of the account. The example brings its own.
  await db.query("delete from trust_account");
  await fillTables(db, companyTables, example);
}
