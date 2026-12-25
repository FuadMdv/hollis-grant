import { describe, expect, it } from "vitest";
import { matterFromInquiry, nextMatterNumber } from "@/lib/matters";
import { searchMatters } from "@/lib/matter-search";
import { buildSeed } from "@/server/seed";

describe("nextMatterNumber", () => {
  it("counts on inside a year and starts again in the next one", () => {
    const matters = [{ number: "2026-009" }, { number: "2025-114" }];
    expect(nextMatterNumber(matters, "2026-12-18")).toBe("2026-010");
    expect(nextMatterNumber(matters, "2027-01-04")).toBe("2027-001");
  });
});

describe("matterFromInquiry", () => {
  it("makes the one who asked the client and names the case after the company", () => {
    const dana = buildSeed().inquiries.find((inquiry) => inquiry.id === "HG-1091")!;
    const { matter, entries } = matterFromInquiry(dana, "2026-065", "2026-12-18");
    expect(matter.title).toBe("Dana Whitfield v. Brightwater LLC");
    expect(matter.parties.map((party) => party.role)).toEqual(["client", "adverse", "adverse"]);
    expect(entries.map((entry) => entry.name)).toEqual(["Dana Whitfield", "Brightwater LLC", "Bob Chen"]);
  });
});

describe("searchMatters", () => {
  const matters = [
    { number: "2024-067", title: "Condo purchase", parties: [{ name: "Robert Chen" }] },
    { number: "2023-114", title: "Old dispute", parties: [{ name: "Bright Water Holdings" }] },
  ];
  it.each([["bob chen", "2024-067"], ["Brightwater LLC", "2023-114"], ["2023", "2023-114"], ["condo", "2024-067"]])("%s finds %s", (query, number) => {
    expect(searchMatters(matters, query).map((matter) => matter.number)).toEqual([number]);
  });
  it("returns everything for an empty search and nothing for a stranger", () => {
    expect(searchMatters(matters, "  ")).toHaveLength(2);
    expect(searchMatters(matters, "Zofia Bell")).toEqual([]);
  });
});
