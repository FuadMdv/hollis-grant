import type { NameMatch } from "./names";

export const AREAS = ["employment", "business", "real_estate"] as const;
export type Area = (typeof AREAS)[number];
export const AREA_LABEL: Record<Area, string> = {
  employment: "Employment",
  business: "Business disputes",
  real_estate: "Real estate",
};

export type Kind = "person" | "company";

export type StaffRole = "paralegal" | "attorney" | "partner";
export type Person = { id: string; name: string; role: StaffRole };

/** A person or company the firm already knows about. */
export type RecordEntry = { id: string; name: string; kind: Kind; aliases: string[] };

/** Read as "from is <type> of to". A spouse link is stored once. */
export const RELATION_TYPES = ["parent", "officer", "spouse"] as const;
export type Relationship = { from: string; to: string; type: (typeof RELATION_TYPES)[number] };

export type MatterRole = "client" | "adverse" | "related" | "witness";
export type Matter = {
  id: string;
  number: string;
  title: string;
  area: Area;
  attorneyId: string;
  openedOn: string;
  closedOn: string | null;
  parties: { recordId: string; role: MatterRole }[];
};

export const PARTY_ROLES = ["prospect", "adverse", "related", "witness"] as const;
export type PartyRole = (typeof PARTY_ROLES)[number];
export type Party = { id: string; name: string; kind: Kind; role: PartyRole };

/** Facts an intake call has to collect. Which ones are needed depends on the practice area. */
export const FACT_KEYS = ["agreement", "agency_charge", "contract", "amount", "property"] as const;
export type FactKey = (typeof FACT_KEYS)[number];
export type Fact = { key: FactKey; value: string };

export const SOURCES = ["website", "email", "phone"] as const;
export type Source = (typeof SOURCES)[number];

export type Inquiry = {
  id: string;
  receivedAt: string;
  source: Source;
  contactName: string;
  contactEmail: string | null;
  text: string;
  area: Area | null;
  eventDate: string | null;
  parties: Party[];
  facts: Fact[];
  summary: string | null;
  attorneyId: string | null;
  matterId: string | null;
};

/** How serious a match is: against a live client, worth a look, or simply someone the firm knows. */
export type Concern = "high" | "review" | "known";

export type Hit = {
  id: string;
  partyId: string;
  partyName: string;
  partyRole: PartyRole;
  recordId: string;
  recordName: string;
  match: NameMatch;
  /** Set when the matched record is not on the matter itself but is one step away from someone who is. */
  via: { recordId: string; name: string; label: string; link: string } | null;
  matter: { id: string; number: string; title: string; isOpen: boolean; openedOn: string; closedOn: string | null; attorney: string };
  matterRole: MatterRole;
  concern: Concern;
  reading: string;
};

export type Check = {
  id: string;
  inquiryId: string;
  ranAt: string;
  ranBy: string;
  parties: Party[];
  /** How much of the record the names were compared with. */
  searched: { names: number; matters: number };
  hits: Hit[];
};

export const OUTCOMES = ["clear", "waive", "decline"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export type Decision = {
  id: string;
  checkId: string;
  outcome: Outcome;
  decidedAt: string;
  decidedBy: string;
  reason: string;
  /** Who agreed in writing. Only for a waiver. */
  consentFrom: string | null;
};
