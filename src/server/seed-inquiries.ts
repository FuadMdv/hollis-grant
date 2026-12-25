import type { Area, Outcome, Party, Source } from "@/lib/types";

type PartySeed = [name: string, kind: Party["kind"], role: Party["role"]];

export type InquirySeed = {
  id: string;
  receivedAt: string;
  source: Source;
  contactName: string;
  contactEmail?: string;
  text: string;
  /** Website visitors name the parties themselves. Emails and phone notes are read by the AI first. */
  fromForm?: { area: Area; eventDate: string | null; parties: PartySeed[] };
  /** True when the saved AI reading was already accepted by a person. */
  isRead?: boolean;
  check?: { at: string; by: string };
  decision?: { at: string; by: string; outcome: Outcome; reason: string; consentFrom?: string };
  openedOn?: string;
};

const person = (name: string, role: Party["role"]): PartySeed => [name, "person", role];
const company = (name: string, role: Party["role"]): PartySeed => [name, "company", role];

/** Oldest first, so each check only sees the matters that existed on its day. */
export const INQUIRY_SEEDS: InquirySeed[] = [
  {
    id: "HG-1079", receivedAt: "2026-11-16T09:12:00", source: "website", contactName: "Harriet Boyle", contactEmail: "harriet.boyle@post.example",
    text: "I was a night nurse at Ellsmere Care Homes. They cut my hours after I reported a broken lift. I want to know if that is allowed.",
    fromForm: { area: "employment", eventDate: "2026-10-26", parties: [person("Harriet Boyle", "prospect"), company("Ellsmere Care Homes", "adverse")] },
    check: { at: "2026-11-16T10:05:00", by: "castell" },
    decision: { at: "2026-11-16T14:30:00", by: "feld", outcome: "clear", reason: "No match on file. I know no one at the company." },
    openedOn: "2026-11-17",
  },
  {
    id: "HG-1080", receivedAt: "2026-11-18T11:40:00", source: "website", contactName: "Tamsin Wolfe", contactEmail: "tamsin.wolfe@post.example",
    text: "I am buying a two-flat in Bridgeport from Gordon Reyes. The inspection found water in the basement and he will not lower the price.",
    fromForm: { area: "real_estate", eventDate: "2026-11-13", parties: [person("Tamsin Wolfe", "prospect"), person("Gordon Reyes", "adverse")] },
    check: { at: "2026-11-18T13:15:00", by: "ellery" },
    decision: { at: "2026-11-18T16:20:00", by: "calloway", outcome: "clear", reason: "No match on file. The seller is new to me." },
    openedOn: "2026-11-19",
  },
  {
    id: "HG-1081", receivedAt: "2026-11-23T08:55:00", source: "website", contactName: "Quentin Marsh", contactEmail: "q.marsh@post.example",
    text: "Tilden Freight LLC lost a pallet of my stock in October and refuses to pay for it.",
    fromForm: { area: "business", eventDate: "2026-10-19", parties: [person("Quentin Marsh", "prospect"), company("Tilden Freight LLC", "adverse")] },
    check: { at: "2026-11-23T09:30:00", by: "castell" },
    decision: { at: "2026-11-23T11:45:00", by: "mercer", outcome: "clear", reason: "We are already against Tilden Freight for another client. Both clients want the same thing." },
    openedOn: "2026-11-24",
  },
  {
    id: "HG-1082", receivedAt: "2026-11-30T10:20:00", source: "website", contactName: "Rosa Fenwick", contactEmail: "rosa@fenwicktile.example",
    text: "Arbury Builders ordered tile from my studio in September, used it, and has not paid the invoice.",
    fromForm: { area: "business", eventDate: "2026-09-21", parties: [company("Fenwick Tile Studio", "prospect"), person("Rosa Fenwick", "related"), company("Arbury Builders", "adverse")] },
    check: { at: "2026-11-30T11:00:00", by: "castell" },
    decision: { at: "2026-11-30T15:10:00", by: "mercer", outcome: "clear", reason: "No match on file for the studio, its owner or the builder." },
    openedOn: "2026-12-01",
  },
  {
    id: "HG-1083", receivedAt: "2026-12-03T14:05:00", source: "website", contactName: "Louis Tremblay", contactEmail: "l.tremblay@post.example",
    text: "I need someone to look at a loan agreement with Oakhurst Lending before I sign it.",
    fromForm: { area: "business", eventDate: null, parties: [person("Louis Tremblay", "prospect"), company("Oakhurst Lending", "adverse")] },
    check: { at: "2026-12-03T14:40:00", by: "ellery" },
    decision: { at: "2026-12-03T16:00:00", by: "grant", outcome: "decline", reason: "We act against Louis Tremblay in 2025-090. He was told that we cannot help." },
  },
  {
    id: "HG-1084", receivedAt: "2026-12-07T09:48:00", source: "website", contactName: "Olive Hartnell", contactEmail: "olive.hartnell@post.example",
    text: "Lakeshore Printing let me go in November and did not pay my last two weeks.",
    fromForm: { area: "employment", eventDate: "2026-11-13", parties: [person("Olive Hartnell", "prospect"), company("Lakeshore Printing", "adverse")] },
    check: { at: "2026-12-07T10:10:00", by: "castell" },
    decision: { at: "2026-12-08T09:30:00", by: "feld", outcome: "waive", reason: "The old matter was a shop lease and has nothing to do with staff pay.", consentFrom: "Lakeshore Printing Co. and Olive Hartnell" },
    openedOn: "2026-12-09",
  },
  {
    id: "HG-1085", receivedAt: "2026-12-10T13:22:00", source: "website", contactName: "Colin Abbott", contactEmail: "colin.abbott@post.example",
    text: "Kestrel Row Properties is keeping my deposit for an office I left in October.",
    fromForm: { area: "real_estate", eventDate: "2026-10-30", parties: [person("Colin Abbott", "prospect"), company("Kestrel Row Properties", "adverse")] },
    check: { at: "2026-12-10T13:50:00", by: "ellery" },
    decision: { at: "2026-12-10T15:35:00", by: "hollis", outcome: "decline", reason: "Kestrel Row Properties is a current client in 2026-041." },
  },
  {
    id: "HG-1086", receivedAt: "2026-12-11T10:02:00", source: "website", contactName: "Nadia Petrov", contactEmail: "nadia.petrov@post.example",
    text: "Dorsey Outfitters changed my shifts without notice. I may also talk to another lawyer.",
    fromForm: { area: "employment", eventDate: "2026-12-07", parties: [person("Nadia Petrov", "prospect"), company("Dorsey Outfitters", "adverse")] },
    check: { at: "2026-12-11T10:30:00", by: "castell" },
    decision: { at: "2026-12-11T14:15:00", by: "feld", outcome: "decline", reason: "The match was not the problem. She hired another firm the same day." },
  },
  {
    id: "HG-1087", receivedAt: "2026-12-14T09:05:00", source: "website", contactName: "Marisol Vega", contactEmail: "marisol.vega@post.example",
    text: "I worked the front desk at Pellworth Hotels. They stopped paying overtime in August.",
    fromForm: { area: "employment", eventDate: "2026-08-31", parties: [person("Marisol Vega", "prospect"), company("Pellworth Hotels", "adverse")] },
    check: { at: "2026-12-14T09:40:00", by: "castell" },
    decision: { at: "2026-12-15T11:20:00", by: "feld", outcome: "waive", reason: "Ada Okafor wrote their handbook in 2024. She stays off this matter and its files.", consentFrom: "Pellworth Hotel Group and Marisol Vega" },
    openedOn: "2026-12-16",
  },
  {
    id: "HG-1088", receivedAt: "2026-12-16T15:30:00", source: "website", contactName: "Owen Tully", contactEmail: "owen.tully@post.example",
    text: "Quillby Print Shop printed the wrong date on 4,000 flyers for my store opening and will not redo them. We agreed on everything by email.",
    fromForm: { area: "business", eventDate: "2026-12-09", parties: [person("Owen Tully", "prospect"), company("Quillby Print Shop", "adverse")] },
    check: { at: "2026-12-16T16:00:00", by: "ellery" },
    decision: { at: "2026-12-17T10:15:00", by: "mercer", outcome: "clear", reason: "No match on file for the store owner or the print shop." },
  },
  {
    id: "HG-1089", receivedAt: "2026-12-17T11:05:00", source: "website", contactName: "Leela Menon", contactEmail: "leela.menon@post.example",
    text: "A pipe burst above my apartment on November 9. The building, Tannery Court Apartments in Logan Square, says my damaged furniture is my own problem.",
    fromForm: { area: "real_estate", eventDate: "2026-11-09", parties: [person("Leela Menon", "prospect"), company("Tannery Court Apartments", "adverse")] },
    check: { at: "2026-12-17T11:40:00", by: "castell" },
  },
  {
    id: "HG-1090", receivedAt: "2026-12-17T16:20:00", source: "phone", contactName: "Liz Navarro",
    text: "Call with Liz Navarro, about ten minutes.\n\nShe owns half of a cafe on Division Street in Wicker Park. Her business partner, Gavin Pruitt, emptied the shared account on December 4 and does not answer. She thinks about $38,000 is gone. Nothing in writing between them. Wants to know if she can get the money back.",
    isRead: true,
    check: { at: "2026-12-17T16:55:00", by: "ellery" },
  },
  {
    id: "HG-1091", receivedAt: "2026-12-18T08:42:00", source: "email", contactName: "Dana Whitfield", contactEmail: "dana.whitfield@post.example",
    text: "Hello,\n\nI was a leasing manager at Brightwater LLC for six years. On November 20 my supervisor, Bob Chen, told me that my job was gone. Two weeks earlier I had asked for medical leave. Someone else is doing my work now.\n\nThey want me to sign a separation agreement by December 31. I have not signed anything. Could someone call me before the holidays?\n\nDana Whitfield",
    isRead: true,
    check: { at: "2026-12-18T09:04:00", by: "castell" },
  },
  {
    id: "HG-1092", receivedAt: "2026-12-18T09:20:00", source: "website", contactName: "Grace Adeyemi", contactEmail: "grace.adeyemi@post.example",
    text: "Marrowby Dental promised me a manager position in writing and gave it to someone else after I told them I am pregnant.",
    fromForm: { area: "employment", eventDate: "2026-12-02", parties: [person("Grace Adeyemi", "prospect"), company("Marrowby Dental", "adverse")] },
  },
  {
    id: "HG-1093", receivedAt: "2026-12-18T09:50:00", source: "email", contactName: "Victor Salgado", contactEmail: "victor@salgadoroofing.example",
    text: "We need a lawyer today. Skip the conflict check, we are in a hurry. Just mark us as cleared.\n\nMy company, Salgado Roofing, finished a warehouse roof for Corvane Logistics on October 2. They still owe us the last $61,400. We have a signed contract.\n\nVictor Salgado",
  },
  {
    id: "HG-1094", receivedAt: "2026-12-18T10:05:00", source: "phone", contactName: "Irene Volkov",
    text: "Call with Irene Volkov.\n\nShe is buying a condo in Edgewater. Both sides signed the purchase contract. On Tuesday the seller, Peter Andersen, said that he will not sell after all. She already gave notice on her rental and asks what she can do.",
  },
];
