import { readInquiry } from "@/ai/read-inquiry";
import { mayCallClaude } from "@/lib/claude-limit";
import { acceptReading } from "@/ai/reading";
import { SAVED_READINGS } from "@/ai/saved-readings";
import { minutesBetween, now, today } from "@/lib/clock";
import { newCaseFile } from "@/lib/case-file";
import { timeLimit } from "@/lib/intake";
import { countMonths } from "@/lib/intake-months";
import { findHits, sizeOf } from "@/lib/conflicts";
import { toCsv } from "@/lib/csv";
import { matterFromInquiry, nextMatterNumber } from "@/lib/matters";
import type { Inquiry, Party, Person } from "@/lib/types";
import { canDecide, decisionProblem, hasNewHits, stageOf, type DecisionInput } from "@/lib/workflow";
import { AREA_LEAD, personName } from "./people";
import { Refusal } from "./refusal";
import type { NewInquiry, PartiesInput, PublicForm } from "./requests";
import type { Store } from "./store";
import { inquiryRow, inquiryView, latestCheck, logRow, matterView } from "./views";

/** Every action the firm can take. Each one checks the person first and works through the store. */
export function createService(store: Store) {
  async function findInquiry(id: string) {
    const inquiry = await store.inquiry(id);
    if (!inquiry) throw new Refusal(404, "This inquiry does not exist.");
    return inquiry;
  }

  const history = async () => ({ checks: await store.checks(), decisions: await store.decisions() });

  async function currentState(inquiry: Inquiry) {
    const { checks, decisions } = await history();
    const check = latestCheck(inquiry.id, checks);
    const decision = decisions.find((d) => d.checkId === check?.id) ?? null;
    return { check, stage: stageOf(inquiry, check, decision) };
  }

  const searchRecord = async (parties: Party[]) => findHits(parties, await store.record(), personName, today());

  async function requireUnopened(inquiry: Inquiry) {
    if (inquiry.matterId) throw new Refusal(409, "A matter is already open for this inquiry.");
  }

  async function addInquiry(inquiry: Pick<Inquiry, "source" | "contactName" | "contactEmail" | "text"> & Partial<Inquiry>) {
    return store.addInquiry({
      receivedAt: now(), area: null, eventDate: null, parties: [], facts: [], summary: null, attorneyId: null, matterId: null, ...inquiry,
    });
  }

  return {
    async listInquiries() {
      const [inquiries, past] = [await store.inquiries(), await history()];
      return inquiries.map((inquiry) => inquiryRow(inquiry, past));
    },

    async getInquiry(viewer: Person, id: string) {
      const { matters } = await store.record();
      return inquiryView(await findInquiry(id), viewer, await history(), matters);
    },

    /** An email or phone note typed in by the intake desk. */
    async takeInquiry(input: NewInquiry) {
      const { id } = await addInquiry(input);
      return { id };
    },

    /** The website form. The visitor names the parties, so nothing has to be read by the AI. */
    async receiveForm({ name, email, area, otherSide, eventDate, text }: PublicForm) {
      const parties: Party[] = [
        { id: "p1", name, kind: "person", role: "prospect" },
        ...otherSide.map((party, i): Party => ({ id: `p${i + 2}`, ...party, role: "adverse" })),
      ];
      const { id } = await addInquiry({
        source: "website", contactName: name, contactEmail: email, text, area, eventDate, parties, attorneyId: AREA_LEAD[area],
      });
      return { reference: id };
    },

    /** Reads the text and returns a proposal. Nothing is stored until a person saves it. */
    async proposeParties(id: string) {
      const { contactName, text, receivedAt } = await findInquiry(id);
      const source = { contactName, text, receivedOn: receivedAt.slice(0, 10) };
      if (!(await mayCallClaude())) {
        if (!SAVED_READINGS[id]) throw new Refusal(409, "The AI reader is off right now. Add the names by hand.");
        return acceptReading(SAVED_READINGS[id], source);
      }
      try {
        return acceptReading(await readInquiry(source), source);
      } catch (error) {
        console.error("Reading an inquiry failed", id, error);
        throw new Refusal(502, "The text could not be read. Try again or add the names by hand.");
      }
    },

    async saveParties(id: string, input: PartiesInput) {
      await requireUnopened(await findInquiry(id));
      const parties = input.parties.map((party, i) => ({ ...party, id: `p${i + 1}` }));
      await store.updateInquiry(id, { ...input, parties, attorneyId: AREA_LEAD[input.area] });
    },

    async runCheck(person: Person, id: string) {
      const inquiry = await findInquiry(id);
      await requireUnopened(inquiry);
      if (!inquiry.parties.length) throw new Refusal(409, "Add the names first. There is nothing to compare yet.");
      await store.addCheck({
        inquiryId: id, ranAt: now(), ranBy: person.id, parties: inquiry.parties,
        searched: sizeOf(await store.record(), today()), hits: await searchRecord(inquiry.parties),
      });
    },

    async decide(person: Person, id: string, input: DecisionInput) {
      const inquiry = await findInquiry(id);
      if (!canDecide(person, inquiry)) throw new Refusal(403, "Only the responsible attorney or a partner can decide.");
      const { check, stage } = await currentState(inquiry);
      if (!check || stage !== "waiting") throw new Refusal(409, "There is no current check to decide on. Run the check again.");
      if (hasNewHits(check, await searchRecord(inquiry.parties))) {
        throw new Refusal(409, "The firm's record has changed since this check. Run the check again.");
      }
      const problem = decisionProblem(input, check);
      if (problem) throw new Refusal(422, problem);
      const added = await store.addDecision({
        checkId: check.id,
        outcome: input.outcome,
        decidedAt: now(),
        decidedBy: person.id,
        reason: input.reason.trim() || "No match found.",
        consentFrom: input.outcome === "waive" ? input.consentFrom!.trim() : null,
      });
      if (!added) throw new Refusal(409, "Someone has already decided on this check.");
    },

    async openMatter(person: Person, id: string) {
      const inquiry = await findInquiry(id);
      if (!canDecide(person, inquiry)) throw new Refusal(403, "Only the responsible attorney or a partner can open a matter.");
      await requireUnopened(inquiry);
      const { check, stage } = await currentState(inquiry);
      if (!check || (stage !== "cleared" && stage !== "waived")) {
        throw new Refusal(409, "A matter can be opened only after the conflict check is cleared or waived.");
      }
      if (hasNewHits(check, await searchRecord(inquiry.parties))) {
        throw new Refusal(409, "The firm's record has changed since this check. Run the check again.");
      }
      const { matters } = await store.record();
      const { matter, entries } = matterFromInquiry({ ...inquiry, attorneyId: inquiry.attorneyId ?? person.id }, nextMatterNumber(matters, today()), today());
      const caseFile = newCaseFile(matter.id, matter.area);
      const limit = timeLimit(inquiry.area, inquiry.eventDate, today());
      // The estimate from the intake becomes the first date to confirm.
      if (limit && limit.state !== "passed") {
        caseFile.deadlines.push({ id: "d1", title: "Last day to file, an estimate", on: limit.dueOn, addedBy: person.id, confirmedBy: null, doneOn: null });
      }
      await store.addMatter(matter, entries, id, caseFile);
      return { number: matter.number };
    },

    async intakeByMonth() {
      return countMonths(await store.earlierMonths(), await store.inquiries(), await store.checks());
    },

    /** Minutes from each check to its decision. Holds no names and no reasons, so everyone may see it. */
    async decisionTimes() {
      const { checks, decisions } = await history();
      return decisions.map(({ checkId, decidedAt }) => minutesBetween(checks.find(({ id }) => id === checkId)!.ranAt, decidedAt));
    },

    async listMatters() {
      const record = await store.record();
      return record.matters.map((matter) => matterView(matter, record)).sort((a, b) => a.number.localeCompare(b.number));
    },

    async listLog(viewer: Person) {
      if (viewer.role === "paralegal") throw new Refusal(403, "The conflict log is open to attorneys and partners.");
      const [inquiries, { checks, decisions }] = [await store.inquiries(), await history()];
      return checks
        .map((check) => logRow(check, inquiries.find((e) => e.id === check.inquiryId)!, decisions, viewer))
        .reverse();
    },

    async exportLog(viewer: Person) {
      if (viewer.role !== "partner") throw new Refusal(403, "Only a partner can export the conflict log.");
      const rows = await this.listLog(viewer);
      return toCsv([
        ["Checked at", "Inquiry", "Checked by", "Names searched", "Matches", "Decision", "Decided at", "Decided by", "Reason", "Written consent from"],
        ...rows.map(({ ranAt, inquiryId, ranBy, names, decision }) => [
          ranAt, inquiryId, ranBy, names.map(({ name }) => name).join("; "),
          names.flatMap(({ name, matches }) => matches.map((match) => `${name}: ${match}`)).join("; "),
          decision?.outcome ?? "waiting", decision?.decidedAt ?? "", decision?.decidedBy ?? "", decision?.reason ?? "", decision?.consentFrom ?? "",
        ]),
      ]);
    },
  };
}
