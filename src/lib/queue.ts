import type { Stage } from "./workflow";

/** The morning question, as three piles: who may be a conflict, whom we may call, and whom we cannot answer yet. */
export const QUEUES = ["conflict", "call", "pending"] as const;
export type Queue = (typeof QUEUES)[number];

type Sortable = { stage: Stage; possible: number; isUrgent: boolean; receivedAt: string };

/** Returns null for a finished inquiry. */
export function queueOf({ stage, possible }: Pick<Sortable, "stage" | "possible">): Queue | null {
  if (stage === "opened" || stage === "declined") return null;
  if (stage === "cleared" || stage === "waived") return "call";
  return stage === "waiting" && possible > 0 ? "conflict" : "pending";
}

/** The folders of the mail: every open letter, one of the piles, or what is finished. */
export type Box = "open" | Queue | "finished";

export function inBox(row: Pick<Sortable, "stage" | "possible">, box: Box): boolean {
  const queue = queueOf(row);
  if (box === "open") return queue !== null;
  return box === "finished" ? queue === null : queue === box;
}

export function boxLink(box: Box, id?: string): string {
  const search = new URLSearchParams({ ...(box !== "open" && { box }), ...(id && { id }) }).toString();
  return search ? `/?${search}` : "/";
}

const PENDING_ORDER: Stage[] = ["waiting", "unchecked", "unread"];

/** Conflicts first, those with a current client on top. Then calls, then the rest by how close it is to an answer. */
export function byQueue(a: Sortable, b: Sortable) {
  return (
    QUEUES.indexOf(queueOf(a)!) - QUEUES.indexOf(queueOf(b)!) ||
    Number(b.isUrgent) - Number(a.isUrgent) ||
    PENDING_ORDER.indexOf(a.stage) - PENDING_ORDER.indexOf(b.stage) ||
    b.receivedAt.localeCompare(a.receivedAt)
  );
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const inWords = (count: number) => WORDS[count] ?? String(count);

/** The point of the day in a few words: conflicts come first, then the rest of the open work. */
export function headline(counts: Record<Queue, number>) {
  if (counts.conflict) return counts.conflict === 1 ? "One inquiry may be a conflict" : `${inWords(counts.conflict)} inquiries may be conflicts`;
  if (counts.pending) return counts.pending === 1 ? "One inquiry is not settled yet" : `${inWords(counts.pending)} inquiries are not settled yet`;
  return "Every open inquiry is settled";
}
