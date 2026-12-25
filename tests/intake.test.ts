import { describe, expect, it } from "vitest";
import { addYears, fromUsDate, toUsDate } from "@/lib/clock";
import { toCsv } from "@/lib/csv";
import { openQuestions, timeLimit } from "@/lib/intake";
import type { Party } from "@/lib/types";

const other: Party = { id: "p", name: "Someone", kind: "person", role: "adverse" };

describe("openQuestions", () => {
  it("asks only for what is missing", () => {
    const questions = openQuestions({ area: "business", parties: [other], eventDate: "2026-01-05", facts: [{ key: "contract", value: "Yes" }] });
    expect(questions).toEqual(["About how much money is in dispute?"]);
  });
  it("asks for the other side and the area when the text gives neither", () => {
    expect(openQuestions({ area: null, parties: [], eventDate: null, facts: [] })).toHaveLength(2);
  });
});

describe("timeLimit", () => {
  const today = "2026-12-18";
  it.each([
    ["2026-02-21", "2026-12-18", 0, "close"], // the last day still counts
    ["2026-02-20", "2026-12-17", -1, "passed"],
    ["2026-04-22", "2027-02-16", 60, "close"],
    ["2026-04-23", "2027-02-17", 61, "later"],
  ])("employment event on %s is due %s", (event, dueOn, daysLeft, state) => {
    expect(timeLimit("employment", event, today)).toMatchObject({ dueOn, daysLeft, state });
  });
  it("says nothing without an area or a date", () => {
    expect(timeLimit(null, "2026-01-01", today)).toBeNull();
    expect(timeLimit("business", null, today)).toBeNull();
  });
  it("takes the earlier day when the event was on February 29", () => {
    expect(addYears("2024-02-29", 5)).toBe("2029-02-28");
  });
});

describe("dates typed by hand", () => {
  it.each([["11/20/2026", "2026-11-20"], ["1/5/2026", "2026-01-05"], ["02/30/2026", null], ["20/11/2026", null], ["soon", null]])("%s is %s", (text, date) => {
    expect(fromUsDate(text)).toBe(date);
    if (date) expect(fromUsDate(toUsDate(date))).toBe(date);
  });
});

describe("toCsv", () => {
  it("quotes commas and disarms cells that a spreadsheet would run", () => {
    expect(toCsv([["Chen, Robert", '=HYPERLINK("x")']])).toBe(`"Chen, Robert","'=HYPERLINK(""x"")"\r\n`);
  });
});
