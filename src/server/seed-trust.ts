import type { CaseFile } from "@/lib/case-file";
import { addDays } from "@/lib/clock";
import { movementsOf, type BankLine, type Trust } from "@/lib/trust";
import type { Matter, RecordEntry } from "@/lib/types";

/** The bank books everything one working day later. */
function nextWorkday(day: string) {
  const next = addDays(day, 1);
  const weekday = new Date(`${next}T12:00:00Z`).getUTCDay();
  return addDays(next, weekday === 6 ? 2 : weekday === 0 ? 1 : 0);
}

/** Two lines the office has not explained yet: a client's first deposit, and a fee that is not the clients' to pay. */
const OPEN_LINES: Omit<BankLine, "id">[] = [
  { on: "2026-12-15", amount: -15, text: "Monthly service fee", repaid: null },
  { on: "2026-12-17", amount: 4000, text: "Wire from O. Hartnell", repaid: null },
];

/** The statement of the bank since October 30, written from the same deposits and invoices. What moved yesterday is not there yet. */
export function buildTrust(files: CaseFile[], matters: Matter[], entries: RecordEntry[]): Trust {
  const all = files.flatMap(movementsOf);
  const lines = all.filter(({ carried, on }) => !carried && on < "2026-12-17").map(({ on, amount, matterId }): Omit<BankLine, "id"> => {
    const matter = matters.find(({ id }) => id === matterId)!;
    const client = entries.find(({ id }) => id === matter.parties.find(({ role }) => role === "client")!.recordId)!;
    return { on: nextWorkday(on), amount, text: amount > 0 ? `Check, ${client.name}` : `Transfer, ${matter.number}`, repaid: null };
  });
  const opening = all.filter(({ carried }) => carried).reduce((sum, { amount }) => sum + amount, 0);
  const dated = [...lines, ...OPEN_LINES].sort((a, b) => a.on.localeCompare(b.on)).map((line, i) => ({ ...line, id: `b${i + 1}` }));
  const inNovember = all.filter(({ on }) => on < "2026-11-30").reduce((sum, { amount }) => sum + amount, 0);
  return { opening, lines: dated, checks: [{ on: "2026-11-27", by: "hollis", bank: inNovember, clients: inNovember }] };
}
