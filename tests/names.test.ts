import { describe, expect, it } from "vitest";
import { compareNames, type Reason } from "@/lib/names";
import type { Kind } from "@/lib/types";

/** [name in the inquiry, name on file, why they match or null] */
type Pair = [string, string, Reason | null];

const companies: Pair[] = [
  ["Brightwater LLC", "Brightwater LLC", "exact"],
  ["Brightwater LLC", "Bright Water Holdings", "spacing"],
  ["Brightwater, L.L.C.", "Brightwater LLC", "format"],
  ["The Ostrander Company", "Ostrander Inc.", "suffix"],
  ["Hale & Moor Ltd", "Hale and Moor Limited", "suffix"],
  ["Café Lindqvist", "Cafe Lindqvist", "format"],
  ["Corvane Logistics Inc", "Corvane Logistics Group", "suffix"],
  ["Corvanne Logistics", "Corvane Logistics", "spelling"],
  ["Brightwatter LLC", "Bright Water Holdings", "spelling"],
  ["Marrowby Dental", "Marrowby Dental of Evanston PC", "partial"],
  ["Ostrander", "Ostrander Millwork Inc.", "partial"],
  ["Brightway Foods", "Bright Water Holdings", null],
  ["Brightway LLC", "Brightwater LLC", null],
  ["Lakeshore", "Lakeshore Printing Co.", null],
  ["Eastside Dental", "Westside Dental", null],
  ["Pier 4 Partners", "Pier 5 Partners", null],
  ["Corvane Logistics", "Corvane Foods", null],
];

const people: Pair[] = [
  ["Bob Chen", "Robert Chen", "nickname"],
  ["Liz Navarro", "Elizabeth Navarro", "nickname"],
  ["Mr. Robert Chen", "Robert Chen", "format"],
  ["Chen, Robert", "Robert Chen", "format"],
  ["Robert Chen Jr.", "Robert Chen", "format"],
  ["Robert A. Chen", "Robert Chen", "format"],
  ["Zhang Wei", "Wei Zhang", "format"],
  ["R. Chen", "Robert Chen", "initial"],
  ["Jon Smyth", "John Smith", "nickname"],
  ["Sara Novak", "Sarah Novak", "spelling"],
  ["Peter Andersen", "Peter Anderson", "spelling"],
  ["Linh Ngyuen", "Linh Nguyen", "spelling"],
  ["Ana Ortega", "Ana Ruiz-Ortega", "partial"],
  ["Mr. Chen", "Robert Chen", "surname"],
  ["José Peña", "Jose Pena", "format"],
  ["Robert Chen", "Richard Chen", null],
  ["Robert Chen", "Robert Chan", null],
  ["Erin Walsh", "Eric Walsh", null],
  ["Dana Whitfield", "Dan Whitfield", null],
  ["Robert Marsh", "Robert Chen", null],
];

const check = (pairs: Pair[], kind: Kind) =>
  it.each(pairs)("%s / %s: %s", (inquiry, record, reason) => {
    expect(compareNames({ name: inquiry, kind }, { name: record, kind })?.reason ?? null).toBe(reason);
    // The answer must not depend on which side the name stands.
    expect(compareNames({ name: record, kind }, { name: inquiry, kind })?.reason ?? null).toBe(reason);
  });

describe("company names", () => check(companies, "company"));
describe("people's names", () => check(people, "person"));

describe("a person and a company", () => {
  it("finds a business that carries the person's name", () => {
    const match = compareNames({ name: "Robert Chen", kind: "person" }, { name: "Robert Chen Consulting LLC", kind: "company" });
    expect(match?.reason).toBe("partial");
  });
  it("does not match on a last name alone", () => {
    expect(compareNames({ name: "Robert Chen", kind: "person" }, { name: "Chen Bakery", kind: "company" })).toBeNull();
  });
});

describe("the columns shown to the attorney", () => {
  it("keeps the spelling of both sides and marks what was not compared", () => {
    const match = compareNames({ name: "Brightwater LLC", kind: "company" }, { name: "Bright Water Holdings", kind: "company" });
    expect(match?.columns).toEqual([
      { left: "Brightwater", right: "Bright Water", state: "changed", note: "Same letters, spacing differs" },
      { left: "LLC", right: "Holdings", state: "ignored", note: "Ending, not compared" },
    ]);
  });
  it("shows a different middle name instead of hiding the match", () => {
    const match = compareNames({ name: "Robert A. Chen", kind: "person" }, { name: "Robert B. Chen", kind: "person" });
    expect(match?.columns[1]).toMatchObject({ state: "changed", note: "Middle name differs" });
  });
});
