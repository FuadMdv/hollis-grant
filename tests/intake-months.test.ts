import { expect, it } from "vitest";
import { sentenceWith } from "@/lib/excerpt";
import { countMonths, median, scaleTop } from "@/lib/intake-months";
import { createService } from "@/server/service";
import { createStore } from "@/server/store";

const service = createService(createStore());

it("adds the app's inquiries to the earlier tally", () => {
  const earlier = [{ month: "2026-11", inquiries: 18, conflicts: 4 }];
  const inquiries = [{ id: "a", receivedAt: "2026-11-16T09:00:00" }, { id: "b", receivedAt: "2026-12-01T09:00:00" }];
  const checks = [{ inquiryId: "b", hits: [{ concern: "high" }] }, { inquiryId: "b", hits: [{ concern: "review" }] }, { inquiryId: "a", hits: [{ concern: "known" }] }];
  expect(countMonths(earlier, inquiries, checks)).toEqual([{ month: "2026-11", inquiries: 19, conflicts: 4 }, { month: "2026-12", inquiries: 1, conflicts: 1 }]);
  expect(earlier[0].inquiries).toBe(18);
});
it("counts December from the inquiries themselves", async () => {
  const months = await service.intakeByMonth();
  expect(months).toHaveLength(12);
  expect(months.at(-1)).toMatchObject({ month: "2026-12", inquiries: 12 });
  expect(scaleTop(months)).toBe(30);
});
it("finds the middle value", () => {
  expect(median([])).toBeNull();
  expect(median([30, 10, 2000])).toBe(30);
  expect(median([10, 20])).toBe(15);
});
it("counts one time for every decision", async () => {
  expect(await service.decisionTimes()).toHaveLength(10);
});
it("quotes the sentence that names the other side", () => {
  const letter = "Hello,\n\nI rent a shop. Brightwater LLC wants me out.\n\nDana";
  expect(sentenceWith("Brightwater LLC", letter)).toBe("Brightwater LLC wants me out.");
  expect(sentenceWith(undefined, letter)).toBe("I rent a shop.");
});
