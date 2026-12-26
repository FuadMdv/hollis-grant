import { canConfirm, engagementLetter, heldFor, nextInvoice, owed, RATE, stepOf, topUpFor, unbilled, type CaseFile, type CaseStep, type Invoice } from "@/lib/case-file";
import type { Area, Matter, Person } from "@/lib/types";
import { canDecide } from "@/lib/workflow";
import { personName, roleOf } from "./people";

export type CaseView = {
  id: string;
  number: string;
  title: string;
  client: string;
  area: Area;
  attorney: string;
  step: CaseStep;
  letter: string;
  letterSentOn: string | null;
  letterSignedOn: string | null;
  deposit: number;
  held: number;
  /** What to ask the client for, zero while the deposit is at least half full. */
  topUp: number;
  time: { id: string; on: string; person: string; hours: number; note: string; amount: number }[];
  next: ReturnType<typeof nextInvoice>;
  invoices: Invoice[];
  owed: number;
  /** Letters and invoices are for the responsible attorney and the partners. */
  mayLead: boolean;
};

export type DeadlineView = {
  id: string;
  matterId: string;
  number: string;
  client: string;
  matterTitle: string;
  title: string;
  on: string;
  addedBy: string;
  confirmedBy: string | null;
  doneOn: string | null;
  mayConfirm: boolean;
};

type OpenCase = { matter: Matter; file: CaseFile; client: string };

export function caseView({ matter, file, client }: OpenCase, viewer: Person): CaseView {
  const { id, number, title, area, attorneyId } = matter;
  const attorney = { name: personName(attorneyId), role: roleOf(attorneyId) };
  return {
    id, number, title, client, area,
    attorney: attorney.name,
    step: stepOf(file),
    letter: engagementLetter({ client, title, attorney, deposit: file.deposit }),
    letterSentOn: file.letterSentOn,
    letterSignedOn: file.letterSignedOn,
    deposit: file.deposit,
    held: heldFor(file),
    topUp: topUpFor(file),
    time: unbilled(file)
      .map(({ personId, ...entry }) => ({ ...entry, person: personName(personId), amount: entry.hours * RATE[roleOf(personId)] }))
      .sort((a, b) => b.on.localeCompare(a.on)),
    next: nextInvoice(file, roleOf),
    invoices: file.invoices.toReversed(),
    owed: owed(file),
    mayLead: canDecide(viewer, matter),
  };
}

export const deadlineViews = ({ matter, file, client }: OpenCase, viewer: Person): DeadlineView[] =>
  file.deadlines.map((deadline) => ({
    ...deadline,
    matterId: matter.id, number: matter.number, matterTitle: matter.title, client,
    addedBy: personName(deadline.addedBy),
    confirmedBy: deadline.confirmedBy && personName(deadline.confirmedBy),
    mayConfirm: canConfirm(viewer, deadline),
  }));
