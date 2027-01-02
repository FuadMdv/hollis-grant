import { newCaseFile, nextInvoice, type CaseFile } from "@/lib/case-file";
import type { Area, Matter } from "@/lib/types";
import { roleOf } from "./people";

/**
 * Hours, invoices and dates for every open matter. They come from the lists below in a fixed order, and the invoices are
 * added up by the same code as the real ones.
 */

const WORK: Record<Area, string[]> = {
  employment: ["Call with the client", "Read the personnel file", "Draft of the complaint", "Notes for the first hearing", "Letter to the employer's lawyer"],
  business: ["Read the contract and the emails", "Draft of the complaint", "Call with the client", "Compared the invoices", "Letter to the other side"],
  real_estate: ["Read the title report", "Call with the client", "Changes to the contract", "Notes on the inspection", "Letter to the seller's lawyer"],
};
const HOURS = [1.5, 0.5, 3, 2, 1, 2.5, 0.75, 4];
const WORK_DAYS = ["2026-12-02", "2026-12-04", "2026-12-08", "2026-12-10", "2026-12-14", "2026-12-16", "2026-12-17"];

const COURT_DATES = ["Answer to the complaint", "Documents to the other side", "Mediation", "List of witnesses", "Reply to the court"];
const PURCHASE_DATES = ["Inspection report", "Loan approval", "Closing"];
/** Two or three a week, none on a holiday. */
const DATES = [
  "2026-12-18", "2027-01-05", "2026-12-22", "2027-01-20", "2026-12-16", "2027-01-07", "2026-12-21", "2026-12-29", "2027-01-14",
  "2026-12-18", "2027-01-04", "2026-12-23", "2027-01-27", "2026-12-28", "2027-01-06", "2026-12-17", "2027-02-03", "2026-12-30", "2027-01-08",
];

const DEPOSIT_LEFT = [1, 0.8, 0.55, 0.9, 0.35, 0.7, 0];

/** Clients who joined this month and have not started yet: the letter is out, or the deposit is missing. */
const STARTING: Record<string, Partial<CaseFile>> = {
  "2026-064": { letterSentOn: "2026-12-16", deadlines: [] },
  "2026-063": {
    letterSentOn: "2026-12-09", letterSignedOn: "2026-12-14",
    deadlines: [{ id: "d1", title: "Reply to the state agency", on: "2027-01-12", addedBy: "castell", confirmedBy: null, doneOn: null }],
  },
};

/** Came in yesterday, so the bank does not show it yet. */
const LATE_CHECK: Record<string, number> = { "2026-041": 2000 };

export function buildCaseFiles(open: Matter[]): CaseFile[] {
  return open.map((matter, index) => {
    const file = newCaseFile(matter.id, matter.area);
    const title = matter.title.includes("lease") ? "Comments on the lease" : pick(matter.title.includes(" v. ") ? COURT_DATES : PURCHASE_DATES, index);
    const on = pick(DATES, index);
    file.deadlines = [{
      id: "d1", title, on, addedBy: index % 4 === 1 ? "castell" : matter.attorneyId,
      confirmedBy: index % 4 === 1 ? null : "castell", doneOn: on < "2026-12-18" ? on : null,
    }];

    const starting = STARTING[matter.number];
    if (starting) return { ...file, ...starting };

    Object.assign(file, { letterSentOn: matter.openedOn, letterSignedOn: matter.openedOn, deposits: [{ id: "p1", on: matter.openedOn, amount: file.deposit }] });
    if (matter.openedOn < "2026-11-10") {
      addTime(file, matter, ["2026-11-12", "2026-11-19", "2026-11-24"], index);
      const { hours, amount } = nextInvoice(file, roleOf);
      // How much of the deposit is left today. Where nothing is left, it paid only half of the last invoice.
      const share = pick(DEPOSIT_LEFT, index);
      const fromDeposit = share ? amount : Math.round(amount / 2);
      file.deposits = depositsOf(matter, fromDeposit + file.deposit * share);
      file.invoices.push({ id: "i1", on: "2026-11-30", hours, amount, fromDeposit, paidOn: share ? "2026-11-30" : null });
      for (const entry of file.time) entry.invoiceId = "i1";
    }
    addTime(file, matter, WORK_DAYS.filter((day, i) => day > matter.openedOn && (i + index) % 3 !== 0), index + 3);
    return file;
  });
}

/** The bank statement of the example starts on October 30. What came before it is one sum. */
function depositsOf({ number, openedOn }: Matter, received: number): CaseFile["deposits"] {
  const late = LATE_CHECK[number] ?? 0;
  const first = openedOn < "2026-10-30" ? { on: "2026-10-30", carried: true } : { on: openedOn };
  return [{ id: "p1", ...first, amount: received - late }, ...(late ? [{ id: "p2", on: "2026-12-17", amount: late }] : [])];
}

function addTime(file: CaseFile, matter: Matter, days: string[], start: number) {
  for (const [i, on] of days.entries()) {
    const personId = (start + i) % 3 === 1 ? "castell" : matter.attorneyId;
    file.time.push({ id: `t${file.time.length + 1}`, on, personId, hours: pick(HOURS, start + i), note: pick(WORK[matter.area], start + i), invoiceId: null });
  }
}

const pick = <T>(list: T[], index: number) => list[index % list.length];
