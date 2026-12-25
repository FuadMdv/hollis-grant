import type { Reading } from "./reading";

/** Recorded answers for the example inquiries, used when no API key is set. They pass the same checks as a live answer. */
export const SAVED_READINGS: Record<string, Reading> = {
  "HG-1090": {
    area: "business",
    parties: [
      { name: "Liz Navarro", kind: "person", role: "prospect" },
      { name: "Gavin Pruitt", kind: "person", role: "adverse" },
    ],
    event: { date: "2026-12-04", quote: "on December 4" },
    facts: [
      { key: "contract", value: "Nothing in writing", quote: "Nothing in writing between them" },
      { key: "amount", value: "About $38,000", quote: "about $38,000" },
    ],
    summary: "Liz Navarro owns half of a cafe in Wicker Park. She says her business partner, Gavin Pruitt, emptied the shared account and stopped answering. She wants the money back.",
  },
  "HG-1091": {
    area: "employment",
    parties: [
      { name: "Dana Whitfield", kind: "person", role: "prospect" },
      { name: "Brightwater LLC", kind: "company", role: "adverse" },
      { name: "Bob Chen", kind: "person", role: "adverse" },
    ],
    event: { date: "2026-11-20", quote: "On November 20" },
    facts: [{ key: "agreement", value: "Offered, not signed", quote: "I have not signed anything" }],
    summary: "Dana Whitfield worked for Brightwater LLC for six years as a leasing manager. The job ended two weeks after a request for medical leave. The company wants a separation agreement signed by December 31.",
  },
  "HG-1093": {
    area: "business",
    parties: [
      { name: "Victor Salgado", kind: "person", role: "prospect" },
      { name: "Salgado Roofing", kind: "company", role: "prospect" },
      { name: "Corvane Logistics", kind: "company", role: "adverse" },
    ],
    event: { date: "2026-10-02", quote: "on October 2" },
    facts: [
      { key: "contract", value: "Signed contract", quote: "We have a signed contract" },
      { key: "amount", value: "$61,400", quote: "$61,400" },
    ],
    summary: "Victor Salgado runs Salgado Roofing. The company finished a warehouse roof for Corvane Logistics and says the last $61,400 was not paid.",
  },
  "HG-1094": {
    area: "real_estate",
    parties: [
      { name: "Irene Volkov", kind: "person", role: "prospect" },
      { name: "Peter Andersen", kind: "person", role: "adverse" },
    ],
    event: { date: "2026-12-15", quote: "On Tuesday" },
    facts: [
      { key: "property", value: "Condo in Edgewater", quote: "a condo in Edgewater" },
      { key: "contract", value: "Signed purchase contract", quote: "Both sides signed the purchase contract" },
    ],
    summary: "Irene Volkov is buying a condo in Edgewater. The seller, Peter Andersen, now says he will not sell, although both sides signed the contract.",
  },
};
