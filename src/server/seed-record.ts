import type { Matter, MatterRole, RecordEntry, Relationship } from "@/lib/types";

const person = (id: string, name: string, ...aliases: string[]): RecordEntry => ({ id, name, kind: "person", aliases });
const company = (id: string, name: string, ...aliases: string[]): RecordEntry => ({ id, name, kind: "company", aliases });

export const ENTRIES: RecordEntry[] = [
  company("bright-water", "Bright Water Holdings", "BW Leasing"),
  company("kestrel-row", "Kestrel Row Properties"),
  company("marrowby", "Marrowby Dental of Evanston PC"),
  company("pellworth", "Pellworth Hotel Group"),
  company("corvane", "Corvane Logistics Group"),
  company("tilden", "Tilden Freight LLC"),
  company("ostrander", "Ostrander Millwork Inc."),
  company("hale-moor", "Hale and Moor Limited"),
  company("lakeshore", "Lakeshore Printing Co."),
  company("lindqvist-cafe", "Cafe Lindqvist"),
  company("dorsey", "Dorsey Outfitters LLC"),
  person("chen", "Robert Chen"),
  person("anderson", "Peter Anderson"),
  person("novak", "Sarah Novak"),
  person("elizabeth-navarro", "Elizabeth Navarro"),
  person("daniel-navarro", "Daniel Navarro"),
  person("lindqvist", "Karin Lindqvist"),
  person("tremblay", "Louis Tremblay"),
  person("whitcomb", "Arthur Whitcomb"),
];

export const RELATIONSHIPS: Relationship[] = [
  { from: "bright-water", to: "kestrel-row", type: "parent" },
  { from: "elizabeth-navarro", to: "daniel-navarro", type: "spouse" },
  { from: "lindqvist", to: "lindqvist-cafe", type: "officer" },
  { from: "whitcomb", to: "hale-moor", type: "officer" },
];

type MatterSeed = [
  number: string, title: string, area: Matter["area"], attorneyId: string, openedOn: string, closedOn: string | null,
  parties: [recordId: string, role: MatterRole][],
];

const MATTER_SEEDS: MatterSeed[] = [
  ["2022-039", "Peter Anderson, house sale in Beverly", "real_estate", "calloway", "2022-05-10", "2022-08-19", [["anderson", "client"]]],
  ["2023-052", "Hale and Moor v. Tilden Freight", "business", "grant", "2023-04-18", "2024-01-26", [["hale-moor", "client"], ["tilden", "adverse"], ["whitcomb", "related"]]],
  ["2023-114", "Marrowby Dental v. Bright Water Holdings", "business", "mercer", "2023-09-11", "2024-06-28", [["marrowby", "client"], ["bright-water", "adverse"]]],
  ["2024-021", "Pellworth Hotel Group, staff handbook", "employment", "okafor", "2024-02-27", "2024-11-15", [["pellworth", "client"]]],
  ["2024-067", "Robert Chen, condo purchase in Uptown", "real_estate", "ibarra", "2024-08-06", "2024-10-04", [["chen", "client"]]],
  ["2025-018", "Corvane Logistics v. Tilden Freight", "business", "mercer", "2025-02-18", null, [["corvane", "client"], ["tilden", "adverse"]]],
  ["2025-043", "Lakeshore Printing, shop lease in Pilsen", "real_estate", "keane", "2025-05-22", "2026-02-27", [["lakeshore", "client"]]],
  ["2025-090", "Karin Lindqvist v. Louis Tremblay", "business", "rao", "2025-11-12", null, [["lindqvist", "client"], ["tremblay", "adverse"], ["lindqvist-cafe", "related"]]],
  ["2026-012", "Sarah Novak v. Dorsey Outfitters", "employment", "feld", "2026-02-03", "2026-07-17", [["novak", "client"], ["dorsey", "adverse"]]],
  ["2026-041", "Kestrel Row Properties, office lease in River North", "real_estate", "calloway", "2026-06-09", null, [["kestrel-row", "client"]]],
  ["2026-058", "Ostrander Millwork v. Daniel Navarro", "business", "brandt", "2026-11-06", null, [["ostrander", "client"], ["daniel-navarro", "adverse"]]],
];

export const MATTERS: Matter[] = MATTER_SEEDS.map(([number, title, area, attorneyId, openedOn, closedOn, parties]) => ({
  id: `m-${number}`, number, title, area, attorneyId, openedOn, closedOn,
  parties: parties.map(([recordId, role]) => ({ recordId, role })),
}));
