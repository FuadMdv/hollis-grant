import { fullMapOf, type MapRow } from "@/lib/conflict-map";
import { canReadNewText } from "@/ai/read-inquiry";
import { SAVED_READINGS } from "@/ai/saved-readings";
import { minutesBetween, now, today } from "@/lib/clock";
import { isOpenOn, possibleConflicts, type FirmRecord } from "@/lib/conflicts";
import { inquiryTitle, sidesOf } from "@/lib/matters";
import type { Area, Check, Decision, Inquiry, Matter, MatterRole, Outcome, Person, Source } from "@/lib/types";
import { canDecide, coversParties, stageOf, type Stage } from "@/lib/workflow";
import { personName } from "./people";

/** What the screens receive. Each view is built for one person and leaves out what that person may not see. */

export type InquiryRow = {
  id: string;
  /** Who asks for help, and whom they are up against once the names are known. */
  name: string;
  against: string | null;
  area: Area | null;
  receivedAt: string;
  source: Source;
  stage: Stage;
  /** Possible conflicts still to decide. */
  possible: number;
  isUrgent: boolean;
};

export type DecisionView = { outcome: Outcome; decidedAt: string; decidedBy: string; reason: string | null; consentFrom: string | null };

export type InquiryView = Pick<Inquiry, "id" | "receivedAt" | "source" | "contactName" | "contactEmail" | "text" | "area" | "eventDate" | "parties" | "facts" | "summary"> & {
  title: string;
  stage: Stage;
  attorney: string | null;
  check: (Pick<Check, "ranAt" | "searched" | "hits"> & { ranBy: string }) | null;
  decision: DecisionView | null;
  matterNumber: string | null;
  mayDecide: boolean;
  /** "live" with an API key, "saved" for an example text, "none" when a person has to read it. */
  reader: "live" | "saved" | "none";
};

export type MatterView = {
  id: string;
  number: string;
  title: string;
  area: Area;
  attorney: string;
  openedOn: string;
  closedOn: string | null;
  isOpen: boolean;
  parties: { name: string; role: MatterRole; also: string[] }[];
};

export type LogRow = {
  id: string;
  inquiryId: string;
  title: string;
  ranAt: string;
  ranBy: string;
  searched: Check["searched"];
  /** Every name in the check with what it was matched to, or an empty list. */
  names: { name: string; matches: string[] }[];
  map: MapRow[];
  possible: number;
  /** From the check to the decision, or to now while nobody has decided. */
  minutesToDecide: number;
  decision: DecisionView | null;
};

type History = { checks: Check[]; decisions: Decision[] };

export function latestCheck(inquiryId: string, checks: Check[]) {
  return checks.findLast((check) => check.inquiryId === inquiryId) ?? null;
}

const decisionOf = (check: Check | null, decisions: Decision[]) => decisions.find((d) => d.checkId === check?.id) ?? null;

/** An attorney's reasoning is privileged. Paralegals see the outcome only. */
export function decisionView(decision: Decision, viewer: Person): DecisionView {
  const mayReadReason = viewer.role !== "paralegal";
  return {
    outcome: decision.outcome,
    decidedAt: decision.decidedAt,
    decidedBy: personName(decision.decidedBy),
    reason: mayReadReason ? decision.reason : null,
    consentFrom: mayReadReason ? decision.consentFrom : null,
  };
}

export function inquiryRow(inquiry: Inquiry, { checks, decisions }: History): InquiryRow {
  const check = latestCheck(inquiry.id, checks);
  const stage = stageOf(inquiry, check, decisionOf(check, decisions));
  const possible = stage === "waiting" ? possibleConflicts(check!.hits) : [];
  return {
    id: inquiry.id,
    ...sidesOf(inquiry),
    area: inquiry.area,
    receivedAt: inquiry.receivedAt,
    source: inquiry.source,
    stage,
    possible: possible.length,
    isUrgent: possible.some((hit) => hit.concern === "high"),
  };
}

export function inquiryView(inquiry: Inquiry, viewer: Person, { checks, decisions }: History, matters: Matter[]): InquiryView {
  const { id, receivedAt, source, contactName, contactEmail, text, area, eventDate, parties, facts, summary } = inquiry;
  const check = latestCheck(id, checks);
  const decision = decisionOf(check, decisions);
  // A check for other names would only mislead, so it stays in the log and leaves the screen.
  const isCurrent = check !== null && (inquiry.matterId !== null || coversParties(check, parties));
  return {
    id, receivedAt, source, contactName, contactEmail, text, area, eventDate, parties, facts, summary,
    title: inquiryTitle(inquiry),
    stage: stageOf(inquiry, check, decision),
    attorney: inquiry.attorneyId && personName(inquiry.attorneyId),
    check: isCurrent ? { ranAt: check.ranAt, ranBy: personName(check.ranBy), searched: check.searched, hits: check.hits } : null,
    decision: isCurrent && decision ? decisionView(decision, viewer) : null,
    matterNumber: matters.find((matter) => matter.id === inquiry.matterId)?.number ?? null,
    mayDecide: canDecide(viewer, inquiry),
    reader: canReadNewText() ? "live" : SAVED_READINGS[id] ? "saved" : "none",
  };
}

export function matterView(matter: Matter, { entries, relationships }: FirmRecord): MatterView {
  const nameOf = (id: string) => entries.find((entry) => entry.id === id)!.name;
  return {
    id: matter.id,
    number: matter.number,
    title: matter.title,
    area: matter.area,
    attorney: personName(matter.attorneyId),
    openedOn: matter.openedOn,
    closedOn: matter.closedOn,
    isOpen: isOpenOn(matter, today()),
    parties: matter.parties.map(({ recordId, role }) => {
      const aliases = entries.find((entry) => entry.id === recordId)!.aliases.map((alias) => `Also known as ${alias}`);
      const links = relationships.flatMap(({ from, to, type }) => {
        if (from !== recordId && to !== recordId) return [];
        const isFrom = from === recordId;
        const other = nameOf(isFrom ? to : from);
        if (type === "spouse") return [`Spouse of ${other}`];
        if (type === "parent") return [isFrom ? `Owns ${other}` : `Owned by ${other}`];
        return [isFrom ? `Runs ${other}` : `Run by ${other}`];
      });
      return { name: nameOf(recordId), role, also: [...aliases, ...links] };
    }),
  };
}

export function logRow(check: Check, inquiry: Inquiry, decisions: Decision[], viewer: Person): LogRow {
  const decision = decisionOf(check, decisions);
  return {
    id: check.id,
    inquiryId: inquiry.id,
    title: inquiryTitle({ contactName: inquiry.contactName, parties: check.parties }),
    ranAt: check.ranAt,
    ranBy: personName(check.ranBy),
    searched: check.searched,
    names: check.parties.map((party) => ({
      name: party.name,
      matches: check.hits
        .filter((hit) => hit.partyId === party.id)
        .map((hit) => `${hit.recordName}${hit.via ? `, ${hit.via.name}` : ""}, matter ${hit.matter.number}`),
    })),
    map: fullMapOf(check.parties, check),
    possible: possibleConflicts(check.hits).length,
    minutesToDecide: minutesBetween(check.ranAt, decision?.decidedAt ?? now()),
    decision: decision && decisionView(decision, viewer),
  };
}
