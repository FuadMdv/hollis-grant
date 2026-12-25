import { areNicknames, isCommonWord, parseCompany, parsePerson, plainWord, type Word } from "./normalize";
import { isCloseSpelling } from "./similarity";
import type { Kind } from "./types";

export const REASONS = {
  exact: "Same name",
  format: "Same name, written differently",
  spacing: "Same letters, different spacing",
  suffix: "Same name, different company ending",
  nickname: "Nickname",
  initial: "Initial matches the first name",
  spelling: "Spelling is one or two letters apart",
  partial: "One name contains the other",
  surname: "Only the last name was given",
} as const;
export type Reason = keyof typeof REASONS;

/** Used only to put stronger matches first. It is never shown and never decides anything. */
const WEIGHT: Record<Reason, number> = {
  exact: 100, format: 98, suffix: 94, spacing: 92, nickname: 88, spelling: 80, initial: 70, partial: 65, surname: 50,
};

/** One column of the comparison: what stands in the inquiry, what stands on file, and how they relate. */
export type Column = { left: string; right: string; state: "same" | "changed" | "ignored"; note: string };
export type NameMatch = { reason: Reason; score: number; columns: Column[]; alias: string | null };

type Named = { name: string; kind: Kind };

const shown = (words: Word[]) => words.map((word) => word.shown).join(" ");
const joined = (words: Word[]) => words.map((word) => word.plain).join("");
const same = (left: string, right: string): Column => ({ left, right, state: "same", note: "Same" });
const changed = (left: string, right: string, note: string): Column => ({ left, right, state: "changed", note });
const result = (reason: Reason, columns: Column[]): NameMatch => ({ reason, score: WEIGHT[reason], columns, alias: null });

/** Returns why two names may belong to the same party, or null when nothing ties them together. */
export function compareNames(inquiry: Named, record: Named): NameMatch | null {
  if (inquiry.name === record.name && inquiry.kind === record.kind) {
    return result("exact", [same(inquiry.name, record.name)]);
  }
  if (inquiry.kind === "person" && record.kind === "person") return comparePeople(inquiry.name, record.name);
  if (inquiry.kind === "company" && record.kind === "company") return compareCompanies(inquiry.name, record.name);
  return comparePersonWithCompany(inquiry, record);
}

function compareCompanies(leftName: string, rightName: string): NameMatch | null {
  const left = parseCompany(leftName);
  const right = parseCompany(rightName);
  const [a, b] = [shown(left.core), shown(right.core)];
  const endings: Column[] =
    left.ending.length || right.ending.length
      ? [{ left: shown(left.ending), right: shown(right.ending), state: "ignored", note: "Ending, not compared" }]
      : [];
  const sameEnding = joined(left.ending) === joined(right.ending);
  const sameWords = left.core.length === right.core.length && left.core.every((w, i) => w.plain === right.core[i].plain);

  if (sameWords) return result(sameEnding ? "format" : "suffix", [same(a, b), ...endings]);
  if (joined(left.core) === joined(right.core)) {
    return result("spacing", [changed(a, b, "Same letters, spacing differs"), ...endings]);
  }
  if (isMisspelled(left.core, right.core)) return result("spelling", [changed(a, b, "Spelling differs"), ...endings]);

  const shared = sharedStart(left.core, right.core);
  if (shared) {
    const extra = changed(shown(left.core.slice(shared)), shown(right.core.slice(shared)), "Extra words");
    return result("partial", [same(shown(left.core.slice(0, shared)), shown(right.core.slice(0, shared))), extra, ...endings]);
  }
  return null;
}

function isMisspelled(a: Word[], b: Word[]) {
  if (a.length === b.length) return a.every((word, i) => word.plain === b[i].plain || isCloseSpelling(word.plain, b[i].plain));
  // "Bright Watter" for "Brightwater": the spacing and one letter are off at the same time.
  return isCloseSpelling(joined(a), joined(b));
}

/** Number of words when the shorter name is the start of the longer one and says enough to identify a company. */
function sharedStart(a: Word[], b: Word[]) {
  const count = Math.min(a.length, b.length);
  if (!a.slice(0, count).every((word, i) => word.plain === b[i].plain)) return 0;
  const isDistinct = count > 1 || (a[0].plain.length >= 5 && !isCommonWord(a[0].plain));
  return isDistinct ? count : 0;
}

function comparePeople(leftName: string, rightName: string): NameMatch | null {
  const left = parsePerson(leftName);
  const right = parsePerson(rightName);

  // Some people write the family name first, without a comma.
  const isSwapped = left.first?.plain === right.last.plain && right.first?.plain === left.last.plain;
  if (isSwapped && left.first && right.first && left.first.plain !== left.last.plain) {
    return result("format", [changed(leftName, rightName, "Same names, other order")]);
  }

  const lastIsSame = left.last.plain === right.last.plain || sharesDoubleName(left.last.shown, right.last.shown);
  if (!lastIsSame && !isCloseSpelling(left.last.plain, right.last.plain)) return null;
  const last = lastColumn(left.last, right.last);
  if (!left.first || !right.first) {
    // A bare surname that is also misspelled says too little.
    if (!lastIsSame) return null;
    return result("surname", [changed(left.first?.shown ?? "", right.first?.shown ?? "", "First name not given"), last]);
  }

  const first = compareFirstNames(left.first, right.first);
  if (!first) return null;
  // Two loose links in one name would tie too many strangers together.
  if (!lastIsSame && first.reason !== "format" && first.reason !== "nickname") return null;

  const middle = middleColumn(left.middle, right.middle);
  const generation = generationColumn(left.generation, right.generation);
  const reason = first.reason === "format" && last.state === "changed" ? (lastIsSame ? "partial" : "spelling") : first.reason;
  return result(reason, [first.column, ...(middle ? [middle] : []), last, ...(generation ? [generation] : [])]);
}

function compareFirstNames(a: Word, b: Word): { reason: Reason; column: Column } | null {
  if (a.plain === b.plain) return { reason: "format", column: same(a.shown, b.shown) };
  if (areNicknames(a.plain, b.plain)) return { reason: "nickname", column: changed(a.shown, b.shown, "Nickname") };
  const isInitial = (a.plain.length === 1 || b.plain.length === 1) && a.plain[0] === b.plain[0];
  if (isInitial) return { reason: "initial", column: changed(a.shown, b.shown, "Initial only") };
  if (isCloseSpelling(a.plain, b.plain)) return { reason: "spelling", column: changed(a.shown, b.shown, "Spelling differs") };
  return null;
}

/** "Ortega" and "Ruiz-Ortega" may be one person before and after a marriage. */
function sharesDoubleName(a: string, b: string) {
  const partsOf = (name: string) => name.split("-").map(plainWord);
  const [left, right] = [partsOf(a), partsOf(b)];
  if (left.length === right.length) return false;
  return left.length > right.length ? left.includes(right[0]) : right.includes(left[0]);
}

function lastColumn(a: Word, b: Word): Column {
  if (a.plain === b.plain) return same(a.shown, b.shown);
  return changed(a.shown, b.shown, sharesDoubleName(a.shown, b.shown) ? "Part of a double name" : "Spelling differs");
}

/** A different middle name does not rule a match out. The attorney sees it and decides. */
function middleColumn(a: Word[], b: Word[]): Column | null {
  if (!a.length && !b.length) return null;
  const [left, right] = [shown(a), shown(b)];
  if (!a.length || !b.length) return { left, right, state: "ignored", note: "Middle name on one side" };
  if (joined(a) === joined(b)) return same(left, right);
  const isInitial = a[0].plain[0] === b[0].plain[0] && (a[0].plain.length === 1 || b[0].plain.length === 1);
  return changed(left, right, isInitial ? "Initial only" : "Middle name differs");
}

/** "Jr." on one side may mean a parent and a child, so the attorney has to see it. */
function generationColumn(a: Word | null, b: Word | null): Column | null {
  if (a?.plain === b?.plain) return null;
  return changed(a?.shown ?? "", b?.shown ?? "", "May be parent and child");
}

/** "Robert Chen" and "Robert Chen Consulting LLC": a business often carries its owner's name. */
function comparePersonWithCompany(inquiry: Named, record: Named): NameMatch | null {
  const personIsLeft = inquiry.kind === "person";
  const person = parsePerson(personIsLeft ? inquiry.name : record.name);
  const company = parseCompany(personIsLeft ? record.name : inquiry.name);
  if (!person.first || company.core.length < 2) return null;
  const [first, last, ...rest] = company.core;
  if (first.plain !== person.first.plain || last.plain !== person.last.plain) return null;

  const personName = `${person.first.shown} ${person.last.shown}`;
  const companyName = `${first.shown} ${last.shown}`;
  const more = shown([...rest, ...company.ending]);
  return result("partial", [
    personIsLeft ? same(personName, companyName) : same(companyName, personName),
    changed(personIsLeft ? "" : more, personIsLeft ? more : "", "Company with this person's name"),
  ]);
}
