import type { Inquiry, Matter, MatterRole, PartyRole, RecordEntry } from "./types";

const ROLE_ON_MATTER: Record<PartyRole, MatterRole> = {
  prospect: "client",
  adverse: "adverse",
  related: "related",
  witness: "witness",
};

/** Numbers restart every year: 2026-074 is followed by 2026-075. */
export function nextMatterNumber(matters: Pick<Matter, "number">[], day: string) {
  const year = day.slice(0, 4);
  const used = matters.filter((m) => m.number.startsWith(`${year}-`)).map((m) => Number(m.number.slice(5)));
  return `${year}-${String(Math.max(0, ...used) + 1).padStart(3, "0")}`;
}

/**
 * Turns an accepted inquiry into a matter. Every party becomes a new entry on file, even when a similar name is
 * already there: two people can share a name, and joining them would hide a later conflict.
 */
export function matterFromInquiry(inquiry: Inquiry, number: string, openedOn: string): { matter: Matter; entries: RecordEntry[] } {
  const entries = inquiry.parties.map((party, i) => ({ id: `${number}-${i + 1}`, name: party.name, kind: party.kind, aliases: [] }));
  return {
    entries,
    matter: {
      id: `m-${number}`,
      number,
      title: inquiryTitle(inquiry),
      area: inquiry.area!,
      attorneyId: inquiry.attorneyId!,
      openedOn,
      closedOn: null,
      parties: inquiry.parties.map((party, i) => ({ recordId: entries[i].id, role: ROLE_ON_MATTER[party.role] })),
    },
  };
}

type Sides = Pick<Inquiry, "contactName" | "parties">;

/** Who asks for help and the main name on the other side. */
export function sidesOf({ contactName, parties }: Sides) {
  const others = parties.filter((party) => party.role === "adverse");
  // A company on the other side names the case better than its manager does.
  const against = others.find((party) => party.kind === "company") ?? others[0];
  return { name: parties.find((party) => party.role === "prospect")?.name ?? contactName, against: against?.name ?? null };
}

/** "Dana Whitfield v. Brightwater LLC" */
export function inquiryTitle(inquiry: Sides) {
  const { name, against } = sidesOf(inquiry);
  return against ? `${name} v. ${against}` : name;
}
