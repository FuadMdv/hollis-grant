import { APP, database, demoDay, type Db } from "./shared-state";

const DEFAULT_CALLS_A_DAY = 40;

/** Counts one call. False once the day has used up its limit, also when two visitors ask at the same moment. */
export async function takeCall(db: Db, day: string, limit: number): Promise<boolean> {
  const taken = await db.query(
    `insert into demo_ai_calls as a (app, day, calls) select $1::text, $2::date, 1 where $3::int > 0
     on conflict (app, day) do update set calls = a.calls + 1 where a.calls < $3::int returning calls`,
    [APP, day, limit],
  );
  return taken.length > 0;
}

/**
 * Whether the next request may go to Claude. The demo is open to anyone, so all visitors share a number of calls a day.
 * This counts the call: ask only right before making it. Without a database only the key decides, as on your own computer.
 */
export async function mayCallClaude(): Promise<boolean> {
  if (!process.env.ANTHROPIC_API_KEY) return false;
  const db = database();
  if (!db) return true;
  const limit = Number(process.env.AI_CALLS_PER_DAY || DEFAULT_CALLS_A_DAY);
  return takeCall(db, demoDay(), Number.isInteger(limit) ? limit : DEFAULT_CALLS_A_DAY);
}
