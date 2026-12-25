import type { MonthCount } from "@/lib/intake-months";
import type { Check, Decision, Inquiry, Matter, RecordEntry } from "@/lib/types";
import type { FirmRecord } from "@/lib/conflicts";
import { database, postgresState, sharedStore } from "@/lib/shared-state";
import { buildSeed, type Tables } from "./seed";

/**
 * Everything the app may do with stored data. For a real firm the same methods work on the tables in
 * supabase/migrations. Checks and decisions can be added and read, never changed or deleted.
 */
export type Store = {
  record(): Promise<FirmRecord>;
  /** The tally from before the app. */
  earlierMonths(): Promise<MonthCount[]>;
  inquiries(): Promise<Inquiry[]>;
  inquiry(id: string): Promise<Inquiry | null>;
  addInquiry(inquiry: Omit<Inquiry, "id">): Promise<Inquiry>;
  updateInquiry(id: string, changes: Partial<Omit<Inquiry, "id">>): Promise<Inquiry>;
  checks(): Promise<Check[]>;
  addCheck(check: Omit<Check, "id">): Promise<Check>;
  decisions(): Promise<Decision[]>;
  /** Returns null when the check already has a decision. */
  addDecision(decision: Omit<Decision, "id">): Promise<Decision | null>;
  addMatter(matter: Matter, entries: RecordEntry[], inquiryId: string): Promise<void>;
};

function memoryStore(tables: Tables): Store {
  return {
    async record() {
      const { entries, relationships, matters } = tables;
      return { entries, relationships, matters };
    },
    async earlierMonths() {
      return tables.earlierMonths;
    },
    async inquiries() {
      return tables.inquiries;
    },
    async inquiry(id) {
      return tables.inquiries.find((inquiry) => inquiry.id === id) ?? null;
    },
    async addInquiry(inquiry) {
      const numbers = tables.inquiries.map(({ id }) => Number(id.slice(3)));
      const added = { ...inquiry, id: `HG-${Math.max(...numbers) + 1}` };
      tables.inquiries.push(added);
      return added;
    },
    async updateInquiry(id, changes) {
      const inquiry = tables.inquiries.find((item) => item.id === id);
      if (!inquiry) throw new Error(`No inquiry ${id}`);
      return Object.assign(inquiry, changes);
    },
    async checks() {
      return tables.checks;
    },
    async addCheck(check) {
      const added = Object.freeze({ ...structuredClone(check), id: `check-${tables.checks.length + 1}` });
      tables.checks.push(added);
      return added;
    },
    async decisions() {
      return tables.decisions;
    },
    async addDecision(decision) {
      if (tables.decisions.some(({ checkId }) => checkId === decision.checkId)) return null;
      const added = Object.freeze({ ...decision, id: `decision-${tables.decisions.length + 1}` });
      tables.decisions.push(added);
      return added;
    },
    async addMatter(matter, entries, inquiryId) {
      tables.matters.push(matter);
      tables.entries.push(...entries);
      await this.updateInquiry(inquiryId, { matterId: matter.id });
    },
  };
}

export const createStore = () => memoryStore(buildSeed());

function openStore(): Store {
  const db = database();
  if (!db) return createStore();
  return sharedStore(postgresState(db, buildSeed), memoryStore, ["record", "earlierMonths", "inquiries", "inquiry", "checks", "decisions"]);
}

// Pages and API routes are bundled apart, so the shared copy lives on the global object.
const shared = globalThis as typeof globalThis & { hollisStore?: Store };
export const store = (shared.hollisStore ??= openStore());
