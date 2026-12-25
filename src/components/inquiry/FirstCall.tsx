import { formatDate } from "@/lib/clock";
import type { TimeLimit } from "@/lib/intake";

/** How much time is left and what is still unknown. Both come from rules, not from the AI. */
export function FirstCall({ limit, questions }: { limit: TimeLimit | null; questions: string[] }) {
  if (!limit && !questions.length) return null;
  return (
    <section className="card first-call">
      {limit && <Limit limit={limit} />}
      {questions.length > 0 && (
        <div>
          <h2>Ask on the first call</h2>
          <ul>{questions.map((question) => <li key={question}>{question}</li>)}</ul>
        </div>
      )}
    </section>
  );
}

function Limit({ limit: { daysLeft, dueOn, label, state } }: { limit: TimeLimit }) {
  return (
    <div>
      <strong>{state === "passed" ? "Time may be up" : `${daysLeft.toLocaleString("en-US")} days left`}</strong>
      <details>
        <summary>{state === "passed" ? "Since" : "Until"} {formatDate(dueOn)}, a first estimate</summary>
        <p>The usual limit is {label}. An attorney checks the real one.</p>
      </details>
    </div>
  );
}
