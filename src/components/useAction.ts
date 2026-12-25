"use client";

import { useState } from "react";

/** Calls one of our API routes and returns its answer. A refusal arrives as an error with a readable message. */
export async function send<T = unknown>(method: "POST" | "PUT", url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error("No connection. Nothing was saved.");
  });
  const answer = await response.json().catch(() => ({ message: "Something went wrong. Nothing was saved." }));
  if (!response.ok) throw new Error(answer.message);
  return answer;
}

/** Keeps a button from being pressed twice and holds the message when the action is refused. */
export function useAction() {
  const [isBusy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  return { isBusy, problem, run };
}
