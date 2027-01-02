import { heldFor, topUpFor, type CaseFile } from "@/lib/case-file";
import { today } from "@/lib/clock";
import { compare, movementsOf, type BankLine, type Comparison, type Movement, type Trust } from "@/lib/trust";
import type { FirmRecord } from "@/lib/conflicts";
import type { Person } from "@/lib/types";
import { personName } from "./people";
import { Refusal } from "./refusal";
import type { TrustStepInput } from "./requests";
import type { Store } from "./store";

type Owner = { id: string; number: string; client: string };

/** Who a matter's money belongs to, by the id of the matter. */
function ownersOf({ matters, entries }: FirmRecord) {
  const names = new Map(entries.map(({ id, name }) => [id, name]));
  return new Map(matters.map(({ id, number, parties }): [string, Owner] => [id, { id, number, client: names.get(parties.find(({ role }) => role === "client")!.recordId)! }]));
}

/** Words that say nothing about who it is. */
const COMMON = new Set(["llc", "inc", "co", "company", "group", "the"]);
/** True when a line of the bank has the number of the matter, or the longest word of the client's name. */
function mentions(text: string, { number, client }: Owner) {
  const words = client.toLowerCase().split(/[^a-z0-9]+/).filter((word) => !COMMON.has(word)).sort((a, b) => b.length - a.length);
  return text.includes(number) || new RegExp(`\\b${words[0]}\\b`, "i").test(text);
}

const compareWith = (trust: Trust, files: CaseFile[], owners: Map<string, Owner>) =>
  compare(trust, files, (line, { matterId }) => matterId !== null && mentions(line.text, owners.get(matterId)!));

/** The client a deposit most likely comes from: somebody we wait for, with the right amount or the right name. */
function likelyOwner(line: BankLine, files: CaseFile[], owners: Map<string, Owner>) {
  if (line.amount < 0) return null;
  const points = (file: CaseFile) => Number(topUpFor(file) === line.amount) + 2 * Number(mentions(line.text, owners.get(file.matterId)!));
  const [best] = files.toSorted((a, b) => points(b) - points(a));
  return best && points(best) ? owners.get(best.matterId)! : null;
}

const WHAT: Record<Movement["what"], string> = { deposit: "Deposit", invoice: "Paid our invoice", repaid: "The office pays back a fee" };

export function createTrust(store: Store) {
  return {
    async view(viewer: Person) {
      const [trust, files, record] = [await store.trust(), await store.caseFiles(), await store.record()];
      const owners = ownersOf(record);
      const { bank, clients, pairs, open, onTheWay, fees, unexplained } = compareWith(trust, files, owners);
      const side = ({ id, on, amount, what, matterId }: Movement) => {
        const owner = matterId === null ? null : owners.get(matterId)!;
        return { id, on, amount, what: WHAT[what], client: owner?.client ?? "Hollis & Grant", number: owner?.number ?? null };
      };
      return {
        bank, clients, unexplained,
        open: open.map((line) => ({ ...line, owner: likelyOwner(line, files, owners) })).sort((a, b) => b.on.localeCompare(a.on)),
        onTheWay: onTheWay.map(side),
        pairs: pairs.map(({ line, movement }) => ({ line, movement: side(movement) })).sort((a, b) => b.line.on.localeCompare(a.line.on)),
        fees: fees.map(({ id, on, amount, text, repaid }) => ({ id, on, amount, text, by: personName(repaid!.by) })),
        checks: trust.checks.toSorted((a, b) => b.on.localeCompare(a.on)).map((check) => ({ ...check, by: personName(check.by) })),
        lastLineOn: trust.lines.map(({ on }) => on).sort().at(-1) ?? null,
        accounts: files.map((file) => {
          const owner = owners.get(file.matterId)!;
          let left = 0;
          return {
            ...owner, held: heldFor(file),
            lines: movementsOf(file).map((movement) => ({ id: movement.id, on: movement.on, what: movement.carried ? "Carried over" : WHAT[movement.what], amount: movement.amount, left: (left += movement.amount) })),
          };
        }).sort((a, b) => b.held - a.held || a.client.localeCompare(b.client)),
        maySign: viewer.role === "partner",
      };
    },

    /** One step. Both sides are read again inside the change, so nobody signs for numbers that have moved. */
    async change(person: Person, step: TrustStepInput) {
      if (step.do === "sign" && person.role !== "partner") throw new Refusal(403, "Only a partner can sign the check.");
      const owners = ownersOf(await store.record());
      await store.changeTrust((trust, files) => apply(trust, files, owners, person, step));
    },
  };
}
export type TrustView = Awaited<ReturnType<ReturnType<typeof createTrust>["view"]>>;

const isPositive = (amount: number) => amount > 0;

function apply(trust: Trust, files: CaseFile[], owners: Map<string, Owner>, person: Person, step: TrustStepInput) {
  if (step.do === "add lines") {
    const known = new Map<string, number>();
    const keyOf = ({ on, amount, text }: Pick<BankLine, "on" | "amount" | "text">) => [on, amount, text].join("|");
    for (const line of trust.lines) known.set(keyOf(line), (known.get(keyOf(line)) ?? 0) + 1);
    for (const line of step.lines) {
      // The same list may be pasted twice. Only what is not here yet is added.
      const seen = known.get(keyOf(line)) ?? 0;
      if (seen) known.set(keyOf(line), seen - 1);
      else trust.lines.push({ ...line, id: `b${trust.lines.length + 1}`, repaid: null });
    }
    return;
  }

  const comparison = compareWith(trust, files, owners);
  if (step.do === "sign") return sign(trust, comparison, person);

  const line = comparison.open.find(({ id }) => id === step.lineId);
  if (!line) throw new Refusal(409, "This line already has its answer.");
  if (step.do === "office pays") {
    if (isPositive(line.amount)) throw new Refusal(409, "Only money that the bank took can be paid back.");
    trust.lines.find(({ id }) => id === line.id)!.repaid = { on: today(), by: person.id };
    return;
  }
  const file = files.find(({ matterId }) => matterId === step.matterId);
  if (!file) throw new Refusal(404, "This client has no open matter.");
  if (!isPositive(line.amount)) throw new Refusal(409, "A client does not pay for what the bank took.");
  file.deposits.push({ id: `p${file.deposits.length + 1}`, on: line.on, amount: line.amount });
}

function sign(trust: Trust, { open, unexplained, bank, clients }: Comparison, person: Person) {
  if (open.length) throw new Refusal(409, "A line of the bank still needs an answer.");
  if (unexplained) throw new Refusal(409, "The two sides do not add up yet.");
  if (trust.checks.some(({ on }) => on === today())) throw new Refusal(409, "Today is already signed.");
  trust.checks.push({ on: today(), by: person.id, bank, clients });
}
