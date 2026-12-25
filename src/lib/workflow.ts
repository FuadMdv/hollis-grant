import type { Check, Decision, Inquiry, Hit, Outcome, Party, Person } from "./types";

export type Stage = "unread" | "unchecked" | "waiting" | "cleared" | "waived" | "declined" | "opened";

const STAGE_OF: Record<Outcome, Stage> = { clear: "cleared", waive: "waived", decline: "declined" };

export const OUTCOME_LABEL: Record<Outcome, string> = { clear: "Cleared", waive: "Waived with consent", decline: "Declined" };

/** Two party lists are the same check only if every name, kind and role is the same. */
const partiesKey = (parties: Party[]) => parties.map((p) => [p.name, p.kind, p.role].join("|")).sort().join("\n");

/** A check answers for the names it was run on. Change a name and it no longer counts. */
export const coversParties = (check: Check, parties: Party[]) => partiesKey(check.parties) === partiesKey(parties);

export function stageOf(inquiry: Pick<Inquiry, "parties" | "matterId">, check: Check | null, decision: Pick<Decision, "outcome"> | null): Stage {
  if (inquiry.matterId) return "opened";
  if (!inquiry.parties.length) return "unread";
  if (!check || !coversParties(check, inquiry.parties)) return "unchecked";
  return decision ? STAGE_OF[decision.outcome] : "waiting";
}

export const isFinished = (stage: Stage) => stage === "opened" || stage === "declined";
export const needsWork = (stage: Stage) => stage === "unread" || stage === "unchecked" || stage === "waiting";

/** The firm's record grows. A match that was not in the check means the check has to be run again. */
export function hasNewHits(check: Check, freshHits: Hit[]) {
  const known = new Set(check.hits.map((hit) => hit.matter.id + hit.recordId));
  return freshHits.some((hit) => !known.has(hit.matter.id + hit.recordId));
}

/** Only the attorney who answers for the inquiry decides, or a partner. */
export function canDecide(person: Person, inquiry: Pick<Inquiry, "attorneyId">) {
  return person.role === "partner" || (person.role === "attorney" && person.id === inquiry.attorneyId);
}

export type DecisionInput = { outcome: Outcome; reason: string; consentFrom: string | null };

const MIN_REASON = 10;

/** Returns what is still missing, or null when the decision can be recorded. */
export function decisionProblem(input: DecisionInput, check: Pick<Check, "hits">): string | null {
  const needsReason = input.outcome !== "clear" || check.hits.length > 0;
  if (needsReason && input.reason.trim().length < MIN_REASON) return "Write a short reason. It goes into the conflict log.";
  if (input.outcome === "waive") {
    if (!check.hits.length) return "There is no match to waive.";
    if (!input.consentFrom?.trim()) return "Name who gave written consent.";
  }
  return null;
}
