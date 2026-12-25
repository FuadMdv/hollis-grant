import { addDays, addYears, daysBetween } from "./clock";
import type { Area, Inquiry, FactKey } from "./types";

const REQUIRED_FACTS: Record<Area, FactKey[]> = {
  employment: ["agreement", "agency_charge"],
  business: ["contract", "amount"],
  real_estate: ["property", "contract"],
};

const FACT_QUESTIONS: Record<FactKey, string> = {
  agreement: "Did you sign an agreement with the employer?",
  agency_charge: "Have you filed a complaint with a state or federal agency?",
  contract: "Is there a written contract?",
  amount: "About how much money is in dispute?",
  property: "Which property is it? Street and district are enough.",
};

/** What to ask on the first call. The list comes from rules, not from the AI. */
export function openQuestions({ area, parties, eventDate, facts }: Pick<Inquiry, "area" | "parties" | "eventDate" | "facts">) {
  const questions: string[] = [];
  if (!parties.some((party) => party.role === "adverse")) questions.push("Who is on the other side? Ask for the full legal name.");
  if (!area) return [...questions, "What kind of problem is it: work, business or property?"];
  if (!eventDate) questions.push("When did it happen?");
  for (const key of REQUIRED_FACTS[area]) {
    if (!facts.some((fact) => fact.key === key)) questions.push(FACT_QUESTIONS[key]);
  }
  return questions;
}

/**
 * The shortest common Illinois or federal time limit in each area, used only as an early warning.
 * It is not legal advice: an attorney checks the real deadline for every inquiry.
 */
const TIME_LIMITS: Record<Area, { label: string; dueFrom: (event: string) => string }> = {
  employment: { label: "300 days for a federal discrimination charge", dueFrom: (event) => addDays(event, 300) },
  business: { label: "5 years for an unwritten contract", dueFrom: (event) => addYears(event, 5) },
  real_estate: { label: "5 years for damage to property", dueFrom: (event) => addYears(event, 5) },
};

const CLOSE_DAYS = 60;

export type TimeLimit = { label: string; dueOn: string; daysLeft: number; state: "passed" | "close" | "later" };

export function timeLimit(area: Area | null, eventDate: string | null, today: string): TimeLimit | null {
  if (!area || !eventDate) return null;
  const { label, dueFrom } = TIME_LIMITS[area];
  const dueOn = dueFrom(eventDate);
  const daysLeft = daysBetween(today, dueOn);
  return { label, dueOn, daysLeft, state: daysLeft < 0 ? "passed" : daysLeft <= CLOSE_DAYS ? "close" : "later" };
}
