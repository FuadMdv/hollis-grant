import { z } from "zod";
import { today } from "@/lib/clock";
import { TIE_NAMES } from "@/lib/relations";
import { AREAS, FACT_KEYS, OUTCOMES, PARTY_ROLES, RELATION_TYPES } from "@/lib/types";

/** The shape of every request body. Lengths are capped so one request cannot flood the search. */

const name = z.string().trim().min(2, "Write the full name.").max(120);
const kind = z.enum(["person", "company"]);
const pastDate = z.iso.date().refine((date) => date <= today(), "The date is in the future.").nullable();

export const newInquirySchema = z.object({
  source: z.enum(["email", "phone"]),
  contactName: name,
  contactEmail: z.email("Check the email address.").max(200).nullable(),
  text: z.string().trim().min(20, "Paste the email or the call note.").max(8000),
});
export type NewInquiry = z.infer<typeof newInquirySchema>;

export const partiesSchema = z.object({
  area: z.enum(AREAS, "Choose the practice area."),
  eventDate: pastDate,
  parties: z
    .array(z.object({ name, kind, role: z.enum(PARTY_ROLES) }))
    .min(1)
    .max(12, "Twelve names at most.")
    .refine((parties) => parties.some((party) => party.role === "prospect"), "Say who is asking for help."),
  facts: z.array(z.object({ key: z.enum(FACT_KEYS), value: z.string().trim().min(1).max(300) })).max(12),
  summary: z.string().trim().max(1500).nullable(),
});
export type PartiesInput = z.infer<typeof partiesSchema>;

export const decisionSchema = z.object({
  outcome: z.enum(OUTCOMES),
  reason: z.string().max(1000),
  consentFrom: z.string().max(200).nullable(),
});

export const publicFormSchema = z.object({
  name,
  email: z.email("Check the email address.").max(200),
  area: z.enum(AREAS, "Choose what this is about."),
  otherSide: z.array(z.object({ name, kind })).min(1, "Name the person or company on the other side.").max(5),
  eventDate: pastDate,
  text: z.string().trim().min(20, "Tell us a little more, one or two sentences.").max(3000),
  understands: z.literal(true, "Please confirm that you have read the note."),
  /** Hidden from people. Only a program that fills in every field writes here. */
  website: z.literal(""),
});
export type PublicForm = z.infer<typeof publicFormSchema>;

/** One step on a matter, see `apply` in cases.ts. */
export const caseStepSchema = z.discriminatedUnion("do", [
  z.object({ do: z.enum(["send letter", "sign letter", "deposit", "invoice"]) }),
  z.object({ do: z.enum(["invoice paid", "confirm deadline", "finish deadline"]), id: z.string().max(20) }),
  z.object({
    do: z.literal("time"),
    on: z.iso.date("Write the date as MM/DD/YYYY.").refine((date) => date <= today(), "The date is in the future."),
    hours: z.number("Write the hours as a number, like 1.5.").min(0.1, "Write at least 0.1 of an hour.").max(16, "Write 16 hours at most."),
    note: z.string().trim().min(3, "Write what was done. The client reads it on the invoice.").max(200),
  }),
  z.object({
    do: z.literal("deadline"),
    on: z.iso.date("Write the date as MM/DD/YYYY.").refine((date) => date >= today(), "The date has passed."),
    title: z.string().trim().min(3, "Write what is due.").max(80),
  }),
]);
export type CaseStepInput = z.infer<typeof caseStepSchema>;

const lineId = z.string().min(1).max(20);

/** One step on the clients' money, see `apply` in trust.ts. */
export const trustStepSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("sign") }),
  z.object({ do: z.literal("office pays"), lineId }),
  z.object({ do: z.literal("put on account"), lineId, matterId: z.string().min(1, "Choose a client.").max(60) }),
  z.object({
    do: z.literal("add lines"),
    lines: z.array(z.object({
      on: z.iso.date().refine((date) => date <= today(), "A line of the bank has a date in the future."),
      amount: z.number().min(-9_999_999).max(9_999_999).refine((amount) => amount !== 0, "A line of the bank has no amount."),
      text: z.string().trim().min(1).max(200),
    })).min(1).max(500, "Add 500 lines at a time."),
  }),
]);
export type TrustStepInput = z.infer<typeof trustStepSchema>;

const entryId = z.string().min(1).max(60);

/** One change to the names on file, see `apply` in people-record.ts. */
export const recordChangeSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("add name"), name, kind }),
  z.object({ do: z.enum(["add alias", "remove alias"]), id: entryId, alias: name }),
  z.object({
    do: z.literal("connect"),
    id: entryId,
    tie: z.enum(TIE_NAMES, "Choose how they belong together."),
    other: z.union([z.object({ id: entryId }), z.object({ name, kind })], "Choose a name."),
  }),
  z.object({ do: z.literal("disconnect"), id: entryId, from: entryId, to: entryId, type: z.enum(RELATION_TYPES) }),
]);
export type RecordChange = z.infer<typeof recordChangeSchema>;

export const sessionSchema = z.object({ personId: z.string().max(40) });
