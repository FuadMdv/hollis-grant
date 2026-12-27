"use client";

import type { CSSProperties } from "react";
import { dollars, hoursOf } from "@/lib/case-file";
import { formatMoment } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";

type FillProps = Pick<CaseView, "time" | "held"> & { chosenId: string | null; onChoose: (id: string) => void };

/** The deposit as one long bar. Every piece of work takes its share of it, and what goes past the end the client pays. */
export function DepositFill({ time, held, chosenId, onChoose }: FillProps) {
  const oldestFirst = time.toReversed();
  const billed = time.reduce((sum, { amount }) => sum + amount, 0);
  const whole = Math.max(held, billed, 1);
  const left = held - billed;
  // Everything before a piece decides whether the deposit still reaches it.
  const spentBefore = (index: number) => oldestFirst.slice(0, index).reduce((sum, { amount }) => sum + amount, 0);

  return (
    <div className="fill" style={{ "--held": held / whole } as CSSProperties}>
      <ul>
        {oldestFirst.map(({ id, amount, note, hours, on }, i) => (
          <li key={id} style={{ "--share": amount / whole, "--turn": i } as CSSProperties} data-over={spentBefore(i) >= held || undefined} data-narrow={amount / whole < 0.2 || undefined}>
            <button aria-pressed={id === chosenId} aria-label={`${note}, ${dollars(amount)}`} title={`${formatMoment(on)}, ${hoursOf(hours)}`} onClick={() => onChoose(id)}>
              {amount / whole > 0.09 && dollars(amount)}
            </button>
          </li>
        ))}
        {left > 0 && <li className="fill-left" style={{ "--share": left / whole } as CSSProperties}>{left / whole > 0.16 && `${dollars(left)} stays`}</li>}
      </ul>
      {left < 0 && held > 0 && <i>Deposit ends</i>}
    </div>
  );
}
