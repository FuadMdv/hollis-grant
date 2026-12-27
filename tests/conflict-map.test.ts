import { expect, test } from "vitest";
import { mapOf } from "@/lib/conflict-map";
import type { Party } from "@/lib/types";

const PARTIES: Party[] = [
  { id: "p1", name: "Dana Whitfield", kind: "person", role: "prospect" },
  { id: "p2", name: "Brightwater LLC", kind: "company", role: "adverse" },
];

test("before a check every name stands alone", () => {
  expect(mapOf(PARTIES, null).map(({ name, way, matter }) => [name, way.length, matter])).toEqual([["Dana Whitfield", 0, null], ["Brightwater LLC", 0, null]]);
});
