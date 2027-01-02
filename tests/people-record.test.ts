import { beforeEach, describe, expect, it } from "vitest";
import type { Person } from "@/lib/types";
import { PEOPLE } from "@/server/people";
import { createPeopleRecord } from "@/server/people-record";
import { recordChangeSchema } from "@/server/requests";
import { createService } from "@/server/service";
import { createStore } from "@/server/store";

const as = (id: string) => PEOPLE.find((person) => person.id === id) as Person;
const [partner, paralegal] = [as("hollis"), as("castell")];
const DANA = "HG-1091"; // waiting, against Brightwater LLC

let record: ReturnType<typeof createPeopleRecord>;
let service: ReturnType<typeof createService>;
beforeEach(() => {
  const store = createStore();
  [record, service] = [createPeopleRecord(store), createService(store)];
});
const find = async (id: string) => (await record.list()).find((item) => item.id === id)!;

describe("connections", () => {
  it("read from both sides and lead to the matters of the other one", async () => {
    expect((await find("bright-water")).links).toMatchObject([{ other: "Kestrel Row Properties", label: "Owns", matters: [{ number: "2026-041", role: "client" }] }]);
    expect((await find("kestrel-row")).links).toMatchObject([{ other: "Bright Water Holdings", label: "Is owned by" }]);
    expect((await find("daniel-navarro")).links[0].label).toBe("Is married to");
  });

  it("change what a conflict check finds, and make an older check too old to decide on", async () => {
    await record.change(paralegal, { do: "connect", id: "bright-water", tie: "ownedBy", other: { id: "pellworth" } });
    const clear = { outcome: "clear", reason: "A different company with the same name.", consentFrom: null } as const;
    await expect(service.decide(partner, DANA, clear)).rejects.toThrow("Run the check again");
    await service.runCheck(paralegal, DANA);
    const { check } = await service.getInquiry(partner, DANA);
    expect(check!.hits.map(({ matter }) => matter.number)).toContain("2024-021");
  });

  it("add a person who is not on file yet", async () => {
    await record.change(paralegal, { do: "connect", id: "corvane", tie: "runBy", other: { name: "Ilse Brandvold", kind: "person" } });
    expect((await find("corvane")).links).toMatchObject([{ other: "Ilse Brandvold", label: "Is run by", matters: [] }]);
  });

  it("are refused when they repeat, turn round or do not fit, and then add no name either", async () => {
    const connect = (id: string, tie: "owns" | "spouse" | "runs", other: string) => record.change(partner, { do: "connect", id, tie, other: { id: other } });
    await expect(connect("bright-water", "owns", "kestrel-row")).rejects.toThrow("on file already");
    await expect(connect("kestrel-row", "owns", "bright-water")).rejects.toThrow("other way round");
    await expect(connect("daniel-navarro", "spouse", "elizabeth-navarro")).rejects.toThrow("on file already");
    await expect(connect("corvane", "runs", "tilden")).rejects.toThrow("does not fit");
    await expect(connect("corvane", "owns", "corvane")).rejects.toThrow("itself");
    const before = (await record.list()).length;
    await expect(record.change(partner, { do: "connect", id: "corvane", tie: "runBy", other: { name: "Someone New", kind: "company" } })).rejects.toThrow("does not fit");
    expect(await record.list()).toHaveLength(before);
  });

  it("are removed by a partner only", async () => {
    const change = { do: "disconnect", id: "bright-water", from: "bright-water", to: "kestrel-row", type: "parent" } as const;
    await expect(record.change(paralegal, change)).rejects.toMatchObject({ status: 403 });
    await record.change(partner, change);
    expect((await find("kestrel-row")).links).toEqual([]);
    await expect(record.change(partner, change)).rejects.toMatchObject({ status: 409 });
  });
});

describe("names", () => {
  it("are not added twice, also when they are written differently", async () => {
    await expect(record.change(paralegal, { do: "add name", name: "chen, robert", kind: "person" })).rejects.toThrow("Robert Chen is on file already");
    const { id } = await record.change(paralegal, { do: "add name", name: "Ilse Brandvold", kind: "person" });
    expect(await find(id)).toMatchObject({ name: "Ilse Brandvold", matters: [], links: [] });
  });

  it("get a second name that a partner can take away", async () => {
    await record.change(paralegal, { do: "add alias", id: "chen", alias: "Robert Zhao" });
    await expect(record.change(paralegal, { do: "add alias", id: "chen", alias: "Robert Zhao" })).rejects.toThrow("on file already");
    await expect(record.change(paralegal, { do: "remove alias", id: "chen", alias: "Robert Zhao" })).rejects.toMatchObject({ status: 403 });
    await record.change(partner, { do: "remove alias", id: "chen", alias: "Robert Zhao" });
    expect((await find("chen")).aliases).toEqual([]);
  });

  it("have to be names", () => {
    expect(recordChangeSchema.safeParse({ do: "add name", name: " x ", kind: "person" }).success).toBe(false);
    expect(recordChangeSchema.safeParse({ do: "connect", id: "chen", tie: "friend", other: { id: "novak" } }).success).toBe(false);
  });
});
