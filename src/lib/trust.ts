import { heldFor, type CaseFile } from "./case-file";
import { daysBetween } from "./clock";

/* Clients' deposits lie on an account of their own. Here that account is compared with what every client should have. */

/** A line of the bank statement. Money that comes in is positive. */
export type BankLine = {
  id: string;
  on: string;
  amount: number;
  text: string;
  /** The bank took something that is not the clients' to pay, so the office puts it back. */
  repaid: { on: string; by: string } | null;
};
/** A day on which a partner found both sides equal. */
export type TrustCheck = { on: string; by: string; bank: number; clients: number };
export type Trust = { /** What was there before the first line. */ opening: number; lines: BankLine[]; checks: TrustCheck[] };

/** Money that moved on our side: a deposit, a transfer for an invoice, or a fee the office pays back. */
export type Movement = { id: string; on: string; amount: number; matterId: string | null; what: "deposit" | "invoice" | "repaid"; carried?: boolean };

const cents = (amount: number) => Math.round(amount * 100) / 100;
const sum = (items: { amount: number }[]) => cents(items.reduce((total, { amount }) => total + amount, 0));

/** Everything that happened to one client's money, oldest first. */
export function movementsOf(file: CaseFile): Movement[] {
  return [
    ...file.deposits.map(({ id, on, amount, carried }): Movement => ({ id: `${file.matterId} ${id}`, on, amount, matterId: file.matterId, what: "deposit", carried })),
    ...file.invoices.filter(({ fromDeposit }) => fromDeposit > 0).map(({ id, on, fromDeposit }): Movement => ({ id: `${file.matterId} ${id}`, on, amount: -fromDeposit, matterId: file.matterId, what: "invoice" })),
  ].sort((a, b) => a.on.localeCompare(b.on));
}

/** A check takes days to arrive. We may also hear from the bank first and write it down later. */
const DAYS_LATE = 10;
const DAYS_EARLY = 5;

export type Pair = { line: BankLine; movement: Movement };
export type Comparison = {
  bank: number;
  clients: number;
  pairs: Pair[];
  /** At the bank, but on nobody's account. */
  open: BankLine[];
  /** On an account, but not at the bank yet. */
  onTheWay: Movement[];
  /** Fees the office pays back. They cancel out. */
  fees: BankLine[];
  /** What no line explains. Anything but zero means that the two sides started from different numbers. */
  unexplained: number;
};

/** Lays the bank statement against our accounts. `isNamed` says whether a line mentions the client or the matter. */
export function compare(trust: Trust, files: CaseFile[], isNamed: (line: BankLine, movement: Movement) => boolean = () => false): Comparison {
  const fees = trust.lines.filter(({ repaid }) => repaid);
  const waiting = [
    ...files.flatMap(movementsOf).filter(({ carried }) => !carried),
    ...fees.map(({ id, amount, repaid }): Movement => ({ id: `${id} repaid`, on: repaid!.on, amount: -amount, matterId: null, what: "repaid" })),
  ];
  const pairs: Pair[] = [];
  const open: BankLine[] = [];
  // Lines that name somebody choose first, so two equal deposits on one day do not change places.
  const fits = (line: BankLine) => waiting.filter((movement) => {
    const days = daysBetween(movement.on, line.on);
    return cents(movement.amount - line.amount) === 0 && days >= -DAYS_EARLY && days <= DAYS_LATE;
  });
  const take = (line: BankLine, movement: Movement) => {
    pairs.push({ line, movement });
    waiting.splice(waiting.indexOf(movement), 1);
  };
  const unnamed = trust.lines.filter((line) => {
    if (line.repaid) return false;
    const named = fits(line).find((movement) => isNamed(line, movement));
    if (named) take(line, named);
    return !named;
  });
  for (const line of unnamed) {
    const [first] = fits(line);
    if (first) take(line, first);
    else open.push(line);
  }
  const bank = cents(trust.opening + sum(trust.lines));
  const clients = cents(files.reduce((total, file) => total + heldFor(file), 0));
  return { bank, clients, pairs, open, onTheWay: waiting, fees, unexplained: cents(bank - sum(open) + sum(waiting) - clients) };
}

/** "$1,240", and "$15.50" when there are cents. */
export const exact = (amount: number) =>
  `${amount < 0 ? "−" : ""}$${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;

export type NewLine = Pick<BankLine, "on" | "amount" | "text">;

/** Reads lines like "12/17/2026, 4000.00, Wire Olive Hartnell". Returns the number of the first line it cannot read. */
export function readStatement(text: string): { lines: NewLine[] } | { badLine: number } {
  const lines: NewLine[] = [];
  for (const [i, row] of text.split(/\r?\n/).entries()) {
    if (!row.trim()) continue;
    const parts = /^\s*"?(\d{1,2})\/(\d{1,2})\/(\d{4})"?\s*[,;\t]\s*(?:"([^"]+)"|([^;\t]+?))\s*[,;\t]\s*"?([^"]*[^"\s])"?\s*$/.exec(row);
    const amount = parts && Number((parts[4] ?? parts[5]).replace(/[$,\s]/g, ""));
    const on = parts && `${parts[3]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
    const isDay = on && new Date(`${on}T12:00:00Z`).toJSON()?.startsWith(on);
    if (!parts || !isDay || !amount) return { badLine: i + 1 };
    lines.push({ on, amount: cents(amount), text: parts[6] });
  }
  return { lines };
}
