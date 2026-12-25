import { describe, expect, it } from "vitest";
import { formatSpan } from "@/lib/clock";

describe("formatSpan", () => {
  it.each([[45, "45 min"], [60, "1 h"], [1439, "23 h"], [1440, "1 day"], [3000, "2 days"]])("%i minutes read as %s", (minutes, text) => {
    expect(formatSpan(minutes)).toBe(text);
  });
});
