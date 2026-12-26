import type { Area, Person } from "@/lib/types";

/** Twelve lawyers, two of them partners, and two paralegals. */
export const PEOPLE: Person[] = [
  { id: "hollis", name: "Margaret Hollis", role: "partner" },
  { id: "grant", name: "Samuel Grant", role: "partner" },
  { id: "feld", name: "Aaron Feld", role: "attorney" },
  { id: "calloway", name: "Ruth Calloway", role: "attorney" },
  { id: "mercer", name: "Joel Mercer", role: "attorney" },
  { id: "okafor", name: "Ada Okafor", role: "attorney" },
  { id: "brandt", name: "Simon Brandt", role: "attorney" },
  { id: "ibarra", name: "Lucia Ibarra", role: "attorney" },
  { id: "keane", name: "Fiona Keane", role: "attorney" },
  { id: "rao", name: "Vikram Rao", role: "attorney" },
  { id: "sorel", name: "Claire Sorel", role: "attorney" },
  { id: "dunmore", name: "Peter Dunmore", role: "attorney" },
  { id: "castell", name: "Nina Castell", role: "paralegal" },
  { id: "ellery", name: "Tom Ellery", role: "paralegal" },
];

/** The attorney who answers for new inquiries in each area. */
export const AREA_LEAD: Record<Area, string> = { employment: "feld", business: "mercer", real_estate: "calloway" };

/** One person per role is enough to try the product. */
export const SWITCHABLE = ["hollis", "feld", "castell"];
export const DEFAULT_PERSON = SWITCHABLE[0];

export const roleOf = (id: string) => PEOPLE.find((person) => person.id === id)!.role;
export const personName = (id: string) => PEOPLE.find((person) => person.id === id)?.name ?? "Website form";
