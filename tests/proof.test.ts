import { describe, expect, it } from "vitest";
import { piecesOf, stopsOf } from "@/lib/proof";
import { buildSeed } from "@/server/seed";

const { checks } = buildSeed();
const hitsOf = (inquiryId: string) => checks.find((check) => check.inquiryId === inquiryId)!.hits;
/** The steps of the most serious match, as the inquiry shows them. */
const read = (inquiryId: string) => {
  const [hit] = hitsOf(inquiryId);
  return [hit.partyName, ...stopsOf(hit).flatMap(({ nameId, reason }) => [reason, nameId])];
};

describe("the steps from a name to a matter", () => {
  it("follows a company to the client it owns", () => {
    expect(read("HG-1091")).toEqual(["Brightwater LLC", "Same letters, different spacing", "bright-water", "Owned by it", "kestrel-row"]);
  });
  it("follows a spouse to an open case", () => {
    expect(read("HG-1090")).toEqual(["Liz Navarro", "Nickname", "elizabeth-navarro", "Spouse", "daniel-navarro"]);
  });
  it("stops at the first name when it is on the matter itself", () => {
    expect(read("HG-1085")).toEqual(["Kestrel Row Properties", "Same name", "kestrel-row"]);
  });
  it("marks the words that differ", () => {
    const [hit] = hitsOf("HG-1091");
    expect(piecesOf(hit, "left")).toEqual([{ text: "Brightwater", state: "changed" }, { text: "LLC", state: "ignored" }]);
    expect(piecesOf(hit, "right")).toEqual([{ text: "Bright Water", state: "changed" }, { text: "Holdings", state: "ignored" }]);
  });
});
