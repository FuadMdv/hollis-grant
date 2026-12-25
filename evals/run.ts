import { readInquiry } from "@/ai/read-inquiry";
import { acceptReading } from "@/ai/reading";
import { CASES } from "./cases";

// Recorded answers check our own rules. `npm run eval -- --live` asks the model instead and needs an API key.
const isLive = process.argv.includes("--live");

let failed = 0;
for (const { name, contactName, text, receivedOn, recorded, problems } of CASES) {
  const source = { contactName, text, receivedOn };
  const reading = isLive ? await readInquiry(source) : recorded;
  const found = problems(acceptReading(reading, source));
  if (found.length) failed++;
  console.log(`${found.length ? "FAIL" : "ok  "} ${name}${found.map((problem) => `\n     ${problem}`).join("")}`);
}
console.log(`\n${CASES.length - failed} of ${CASES.length} passed on ${isLive ? "live" : "recorded"} answers`);
process.exit(failed ? 1 : 0);
