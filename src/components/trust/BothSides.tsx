"use client";

import { useState, type ReactNode } from "react";
import { shortDay } from "@/lib/clock";
import { exact } from "@/lib/trust";
import type { TrustView } from "@/server/trust";

/** Enough to see that the rest agrees. */
const FEW = 4;

type SideProps = { title: string; note: string; amount: number };
const Side = ({ title, note, amount }: SideProps) => <div className="side-line"><p><b>{title}</b><small>{note}</small></p><strong>{amount > 0 && "+"}{exact(amount)}</strong></div>;
const Gap = ({ children }: { children: ReactNode }) => <div className="side-gap">{children}</div>;

/** The bank on the left, our clients' accounts on the right. A line that has no partner leaves a gap. */
export function BothSides({ view: { open, onTheWay, fees, pairs }, questionId }: { view: TrustView; questionId?: string }) {
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll ? pairs : pairs.slice(0, FEW);
  return (
    <section className="both-sides" aria-label="Bank and clients, line by line">
      <header><h3>Bank</h3><h3>Our clients’ accounts</h3></header>
      <ul>
        {open.map(({ id, text, on, amount }) => (
          <li key={id} data-state="open" data-chosen={id === questionId || undefined}><Side title={text} note={shortDay(on)} amount={amount} /><Gap>{amount > 0 ? "On nobody’s account" : "No client pays this"}</Gap></li>
        ))}
        {onTheWay.map(({ id, client, what, on, amount }) => (
          <li key={id} data-state="way"><Gap>Not at the bank yet</Gap><Side title={client} note={`${what}, ${shortDay(on)}`} amount={amount} /></li>
        ))}
        {fees.map(({ id, text, on, amount, by }) => (
          <li key={id} data-state="same"><Side title={text} note={shortDay(on)} amount={amount} /><Gap>The office pays it back, {by}</Gap></li>
        ))}
        {shown.map(({ line, movement }) => (
          <li key={line.id} data-state="same"><Side title={line.text} note={shortDay(line.on)} amount={line.amount} /><Side title={movement.client} note={`${movement.what}, ${shortDay(movement.on)}`} amount={movement.amount} /></li>
        ))}
      </ul>
      {pairs.length > FEW && <button className="text-button" onClick={() => setShowsAll(!showsAll)}>{showsAll ? "Show fewer" : `Show all ${pairs.length} that agree`}</button>}
    </section>
  );
}
