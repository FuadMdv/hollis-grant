import type { Area, Person, StaffRole } from "./types";

/** What happens on a matter after it is opened: the agreement, the deposit, time, invoices and dates. */
export type TimeEntry = { id: string; on: string; personId: string; hours: number; note: string; invoiceId: string | null };
export type Invoice = { id: string; on: string; hours: number; amount: number; fromDeposit: number; paidOn: string | null };
/** `carried` was there before the first line of the bank statement. */
export type Deposit = { id: string; on: string; amount: number; carried?: boolean };
export type Deadline = { id: string; title: string; on: string; addedBy: string; confirmedBy: string | null; doneOn: string | null };

export type CaseFile = {
  matterId: string;
  /** What the client keeps with us while we work, in dollars. */
  deposit: number;
  letterSentOn: string | null;
  letterSignedOn: string | null;
  /** All deposits received. What is left of them is `heldFor`. */
  deposits: Deposit[];
  time: TimeEntry[];
  invoices: Invoice[];
  deadlines: Deadline[];
};

/** Dollars an hour. */
export const RATE: Record<StaffRole, number> = { partner: 450, attorney: 320, paralegal: 140 };
export const DEPOSIT: Record<Area, number> = { employment: 4000, business: 6000, real_estate: 3500 };

export const newCaseFile = (matterId: string, area: Area): CaseFile => ({
  matterId, deposit: DEPOSIT[area], letterSentOn: null, letterSignedOn: null, deposits: [], time: [], invoices: [], deadlines: [],
});

const sum = <T>(items: T[], pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0);

/** The client's money that we still hold. */
export const heldFor = (file: CaseFile) => sum(file.deposits, ({ amount }) => amount) - sum(file.invoices, (invoice) => invoice.fromDeposit);

/** What it takes to fill the deposit up again. Zero while at least half of it is there. */
export function topUpFor(file: CaseFile) {
  const held = heldFor(file);
  return held < file.deposit / 2 ? file.deposit - held : 0;
}

export type CaseStep = "letter" | "signature" | "deposit" | "working";

/** Work starts when the letter is signed and the deposit is here, in this order. */
export function stepOf(file: CaseFile): CaseStep {
  if (!file.letterSentOn) return "letter";
  if (!file.letterSignedOn) return "signature";
  return file.deposits.length ? "working" : "deposit";
}

export const unbilled = (file: CaseFile) => file.time.filter((entry) => !entry.invoiceId);

/** Adds up the hours that are not on an invoice yet. The deposit pays first, the client pays the rest. */
export function nextInvoice(file: CaseFile, roleOf: (personId: string) => StaffRole) {
  const entries = unbilled(file);
  const amount = Math.round(sum(entries, (entry) => entry.hours * RATE[roleOf(entry.personId)]));
  const fromDeposit = Math.min(amount, heldFor(file));
  return { hours: sum(entries, (entry) => entry.hours), amount, fromDeposit, toPay: amount - fromDeposit };
}

export const owed = (file: CaseFile) => sum(file.invoices, (invoice) => (invoice.paidOn ? 0 : invoice.amount - invoice.fromDeposit));

/** A wrong date can lose a case, so a second person compares it with the court paper. */
export const canConfirm = (person: Person, deadline: Deadline) => !deadline.confirmedBy && !deadline.doneOn && deadline.addedBy !== person.id;

export const dollars = (amount: number) => `$${Math.round(amount).toLocaleString("en-US")}`;
export const hoursOf = (hours: number) => `${hours.toLocaleString("en-US")} ${hours === 1 ? "hour" : "hours"}`;

type LetterFacts = { client: string; title: string; attorney: { name: string; role: StaffRole }; deposit: number };

/** The agreement with the client. Plain text from a template, so an attorney can read it before it goes out. */
export function engagementLetter({ client, title, attorney, deposit }: LetterFacts) {
  return [
    `Dear ${client},`,
    `Thank you for choosing Hollis & Grant. This letter sets out how we will work for you on this matter: ${title}.`,
    `${attorney.name} is responsible for your matter. An hour costs ${dollars(RATE[attorney.role])}, and an hour of a paralegal ${dollars(RATE.paralegal)}. We send an invoice every month with each piece of work on it.`,
    `Before we start we ask for a deposit of ${dollars(deposit)}. It stays your money until an invoice is paid from it, and whatever is left at the end goes back to you.`,
    "Please sign this letter and send it back to us. We start when we have the letter and the deposit.",
    `${attorney.name}\nHollis & Grant`,
  ].join("\n\n");
}
