/** How many people asked for help in a month, and for how many the check found a possible conflict. */
export type MonthCount = { month: string; inquiries: number; conflicts: number };

type Received = { id: string; receivedAt: string };
type Checked = { inquiryId: string; hits: { concern: string }[] };

/** Adds the inquiries in the app to the earlier tally. A corrected check counts once. */
export function countMonths(earlier: MonthCount[], inquiries: Received[], checks: Checked[]): MonthCount[] {
  const months = new Map(earlier.map((count) => [count.month, { ...count }]));
  const conflicts = new Set(checks.filter(({ hits }) => hits.some(({ concern }) => concern !== "known")).map(({ inquiryId }) => inquiryId));
  for (const { id, receivedAt } of inquiries) {
    const month = receivedAt.slice(0, 7);
    const count = months.get(month) ?? { month, inquiries: 0, conflicts: 0 };
    count.inquiries += 1;
    if (conflicts.has(id)) count.conflicts += 1;
    months.set(month, count);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

/** The top line of the scale: the next step of ten above the largest month. */
export const scaleTop = (months: MonthCount[]) => Math.max(10, Math.ceil(Math.max(...months.map(({ inquiries }) => inquiries)) / 10) * 10);

/** The middle value, so one slow answer does not change the picture. */
export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
