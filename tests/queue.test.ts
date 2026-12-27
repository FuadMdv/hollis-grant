import { expect, it } from "vitest";
import { boxLink, byQueue, headline, inBox, queueOf } from "@/lib/queue";
import { createService } from "@/server/service";
import { createStore } from "@/server/store";

it("puts conflicts first, then people to call, then the rest", async () => {
  const rows = (await createService(createStore()).listInquiries()).filter((row) => queueOf(row));
  expect(rows.sort(byQueue).map((row) => [row.name, queueOf(row)])).toEqual([
    ["Dana Whitfield", "conflict"],
    ["Liz Navarro", "conflict"],
    ["Owen Tully", "call"],
    ["Leela Menon", "pending"],
    ["Grace Adeyemi", "pending"],
    ["Irene Volkov", "pending"],
    ["Victor Salgado", "pending"],
  ]);
});
it("leaves finished inquiries out", () => {
  expect(queueOf({ stage: "opened", possible: 0 })).toBeNull();
  expect(queueOf({ stage: "declined", possible: 2 })).toBeNull();
});
it("says the point of the day", () => {
  expect(headline({ conflict: 2, call: 1, pending: 4 })).toBe("Two inquiries may be conflicts");
  expect(headline({ conflict: 1, call: 1, pending: 4 })).toBe("One inquiry may be a conflict");
  expect(headline({ conflict: 0, call: 1, pending: 12 })).toBe("12 inquiries are not settled yet");
  expect(headline({ conflict: 0, call: 3, pending: 0 })).toBe("Every open inquiry is settled");
});

it("every inquiry lies in one pile, and the open ones together", () => {
  const conflict = { stage: "waiting", possible: 1 } as const;
  const finished = { stage: "declined", possible: 0 } as const;
  expect([inBox(conflict, "open"), inBox(conflict, "conflict"), inBox(conflict, "call"), inBox(conflict, "finished")]).toEqual([true, true, false, false]);
  expect([inBox(finished, "open"), inBox(finished, "finished")]).toEqual([false, true]);
  expect([boxLink("open"), boxLink("call"), boxLink("call", "HG-1")]).toEqual(["/", "/?box=call", "/?box=call&id=HG-1"]);
});
