import { writeFile } from "node:fs/promises";

/*
 * Measures a live eval run from the outside: every answer from the API is timed and its tokens are counted, so the
 * code under test stays as it is in the app. The result goes to evals/RESULTS.md, where every run replaces the last.
 */

/** Dollars per million tokens, read on December 23, 2026 from platform.claude.com/docs/en/about-claude/pricing. */
const PRICES = {
  "claude-opus-5-6": { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 },
  "claude-sonnet-5-6": { input: 2, cacheWrite: 2.5, cacheRead: 0.1, output: 10 },
};

type Usage = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };
type Call = { model: string; seconds: number; usage: Usage };
type Score = { passed: number; total: number; failed: string[] };

const costOf = ({ model, usage }: Call) => {
  const price = Object.entries(PRICES).find(([name]) => model.startsWith(name))?.[1];
  if (!price) throw new Error(`Add the price of ${model} to evals/measure.ts.`);
  const { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens } = usage;
  return (input_tokens * price.input + output_tokens * price.output + (cache_creation_input_tokens ?? 0) * price.cacheWrite + (cache_read_input_tokens ?? 0) * price.cacheRead) / 1_000_000;
};

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);

function resultsPage(calls: Call[], { passed, total, failed }: Score) {
  const seconds = calls.map((call) => call.seconds).sort((a, b) => a - b);
  const cost = sum(calls.map(costOf));
  const tokens = (count: (usage: Usage) => number) => sum(calls.map(({ usage }) => count(usage))).toLocaleString("en-US");
  return `# Live eval run

Written by \`npm run eval -- --live\`. Real answers from Claude, checked by the same code the app uses.

| | |
|---|---|
| Date | ${new Date().toISOString().slice(0, 10)} |
| Model | ${[...new Set(calls.map((call) => call.model))].join(", ")} |
| Cases passed | ${passed} of ${total} |
| Calls | ${calls.length} |
| Time per call | ${seconds[Math.floor(seconds.length / 2)].toFixed(1)} s in the middle, ${seconds.at(-1)!.toFixed(1)} s at most |
| Tokens | ${tokens((usage) => usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0))} in, ${tokens((usage) => usage.output_tokens)} out |
| Cost | $${cost.toFixed(3)} in all, $${(cost / calls.length).toFixed(4)} per call |

${failed.length ? `Failed:\n\n${failed.map((name) => `- ${name}`).join("\n")}` : "No case failed."}
`;
}

/** Call it before the first question. The returned function saves the results. */
export function measureCalls() {
  const calls: Call[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const startedAt = performance.now();
    const response = await realFetch(input, init);
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.hostname === "api.anthropic.com" && response.ok) {
      const { model, usage } = (await response.clone().json()) as Omit<Call, "seconds">;
      calls.push({ model, usage, seconds: (performance.now() - startedAt) / 1000 });
    }
    return response;
  };

  return async (score: Score) => {
    globalThis.fetch = realFetch;
    if (!calls.length) throw new Error("Claude did not answer once, so there is nothing to save. Is ANTHROPIC_API_KEY right?");
    const page = resultsPage(calls, score);
    await writeFile(new URL("./RESULTS.md", import.meta.url), page);
    console.log(`\n${page}`);
  };
}
