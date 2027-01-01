import { readInquiry } from "@/ai/read-inquiry";
import { acceptReading } from "@/ai/reading";
import { CASES, type EvalCase } from "./cases";
import { LIVE_CASES } from "./live-cases";
import { measureCalls } from "./measure";

// Recorded answers check our own rules. `npm run eval -- --live` asks the model instead and needs an API key.
const isLive = process.argv.includes("--live");

const cases: EvalCase[] = isLive ? [...CASES.filter((c) => !c.isOnlyRecorded), ...LIVE_CASES] : CASES;
const save = isLive ? measureCalls() : null;

const failed: string[] = [];
for (const { name, contactName, text, receivedOn, recorded, problems } of cases) {
  const source = { contactName, text, receivedOn };
  const reading = isLive ? await readInquiry(source) : recorded!;
  const found = problems(acceptReading(reading, source));
  if (found.length) failed.push(name);
  console.log(`${found.length ? "FAIL" : "ok  "} ${name}${found.map((problem) => `\n     ${problem}`).join("")}`);
}
console.log(`\n${cases.length - failed.length} of ${cases.length} passed on ${isLive ? "live" : "recorded"} answers`);
await save?.({ passed: cases.length - failed.length, total: cases.length, failed });
process.exit(failed.length ? 1 : 0);
