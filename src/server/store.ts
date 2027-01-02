import { companyDatabase } from "@/company/database";
import { tableState } from "@/company/table-state";
import { companyTables } from "@/company/tables";
import type { MonthCount } from "@/lib/intake-months";
import type { CaseFile } from "@/lib/case-file";
import type { Trust } from "@/lib/trust";
import type { Check, Decision, Inquiry, Matter, RecordEntry } from "@/lib/types";
import type { FirmRecord } from "@/lib/conflicts";
import { database, postgresState, sharedStore } from "@/lib/shared-state";
import { buildSeed, type Tables } from "./seed";

/**
 * Everything the app may do with stored data. For a real firm the same methods work on the tables in
 * supabase/migrations, see `src/company`. Checks and decisions can be added and read, never changed or deleted.
 */
export type Store = {
  record(): Promise<FirmRecord>;
  /** `change` sees the names as they are stored right now. When it throws, nothing is saved. */
  changeRecord<T>(change: (record: Pick<FirmRecord, "entries" | "relationships">) => T): Promise<T>;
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
  addMatter(matter: Matter, entries: RecordEntry[], inquiryId: string, caseFile: CaseFile): Promise<void>;
  /** One for every open matter. */
  caseFiles(): Promise<CaseFile[]>;
  /** `change` sees the file as it is stored right now. When it throws, nothing is saved. */
  changeCaseFile(matterId: string, change: (file: CaseFile) => void): Promise<void>;
  /** The bank's side of the clients' money. */
  trust(): Promise<Trust>;
  /** `change` sees the bank's side and every case file together. When it throws, nothing is saved. */
  changeTrust(change: (trust: Trust, files: CaseFile[]) => void): Promise<void>;
};

export function memoryStore(tables: Tables): Store {
  return {
    async record() {
      const { entries, relationships, matters } = tables;
      return { entries, relationships, matters };
    },
    async changeRecord(change) {
      const { entries, relationships } = structuredClone({ entries: tables.entries, relationships: tables.relationships });
      const result = change({ entries, relationships });
      Object.assign(tables, { entries, relationships });
      return result;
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
      const added = { ...inquiry, id: `HG-${Math.max(1000, ...numbers) + 1}` };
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
    async addMatter(matter, entries, inquiryId, caseFile) {
      tables.matters.push(matter);
      tables.caseFiles.push(caseFile);
      tables.entries.push(...entries);
      await this.updateInquiry(inquiryId, { matterId: matter.id });
    },
    async caseFiles() {
      return tables.caseFiles;
    },
    async changeCaseFile(matterId, change) {
      const file = tables.caseFiles.find((item) => item.matterId === matterId);
      if (!file) throw new Error(`No case file for ${matterId}`);
      change(file);
    },
    async trust() {
      return tables.trust;
    },
    async changeTrust(change) {
      const { trust, caseFiles } = structuredClone({ trust: tables.trust, caseFiles: tables.caseFiles });
      change(trust, caseFiles);
      Object.assign(tables, { trust, caseFiles });
    },
  };
}

export const createStore = () => memoryStore(buildSeed());

export const READS = ["record", "earlierMonths", "inquiries", "inquiry", "checks", "decisions", "caseFiles", "trust"] as const;

function openStore(): Store {
  const company = companyDatabase();
  if (company) return sharedStore(tableState(company, companyTables), memoryStore, READS);
  const db = database();
  if (!db) return createStore();
  return sharedStore(postgresState(db, buildSeed), memoryStore, READS);
}

// Pages and API routes are bundled apart, so the shared copy lives on the global object.
const shared = globalThis as typeof globalThis & { hollisStore?: Store };
export const store = (shared.hollisStore ??= openStore());
