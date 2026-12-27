"use client";

import { ArrowUpRight, PiggyBank, Receipt } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { dollars, hoursOf } from "@/lib/case-file";
import { formatDate } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";
import { Initials } from "../Initials";
import { payment } from "../matter/TimeCard";
import { useCaseStep } from "../matter/useCaseStep";

const FIRST_CLIENTS = 6;

/** The deposit of every client with a bar of what is left, the most unbilled work on top, and the next invoice of the chosen one. */
export function BillingDesk({ items }: { items: CaseView[] }) {
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [showsAll, setShowsAll] = useState(false);
  // An unpaid invoice comes first, then the most hours that nobody has billed.
  const sorted = [...items].sort((a, b) => b.owed - a.owed || b.next.amount - a.next.amount || a.number.localeCompare(b.number));
  const chosen = items.find(({ id }) => id === chosenId) ?? sorted[0];
  return (
    <>
      <section className="tray clients">
        <header>
          <h2><PiggyBank /> Deposits</h2>
          <button className="text-button" onClick={() => setShowsAll(!showsAll)}>{showsAll ? "Show fewer" : `Show all ${items.length}`}</button>
        </header>
        <div className="tray-card">
          <ul>
            {(showsAll ? sorted : sorted.slice(0, FIRST_CLIENTS)).map((item) => (
              <li key={item.id}>
                <button
                  className="deposit" aria-pressed={item === chosen} onClick={() => setChosenId(item.id)}
                >
                  <b>{item.client}</b>
                  <strong>{dollars(item.held)}</strong>
                  <small>left of {dollars(item.deposit)}</small>
                  <i className="bar" data-low={item.topUp > 0 || undefined} style={{ "--share": Math.min(1, item.held / item.deposit) } as CSSProperties} />
                  <span className={item.owed ? "bad" : undefined}>{item.owed ? `Owes ${dollars(item.owed)}` : `${dollars(item.next.amount)} not billed`}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <NextInvoice key={chosen.id} item={chosen} />
    </>
  );
}

function NextInvoice({ item }: { item: CaseView }) {
  const { id, client, number, title, next, invoices, step, topUp, mayLead, attorney } = item;
  const { isBusy, problem, take } = useCaseStep(id);
  const [last] = invoices;
  const unpaid = invoices.find((invoice) => !invoice.paidOn);
  return (
    <section className="tray invoice">
      <header>
        <h2><Receipt /> {unpaid ? "Unpaid invoice" : "Next invoice"}</h2>
        <Link href={`/matters/${number}`} aria-label={`Open ${title}`}><ArrowUpRight /></Link>
      </header>
      <div className="tray-card">
        <div className="choice-person"><Initials name={client} /><p><b>{client}</b><small>{number}, {attorney}</small></p></div>
        <p className="big"><b>{dollars(unpaid ? item.owed : next.amount)}</b> <small>{unpaid ? `sent ${formatDate(unpaid.on)}` : hoursOf(next.hours)}</small></p>
        <p className="quiet">{unpaid ? `The deposit paid ${dollars(unpaid.fromDeposit)} of ${dollars(unpaid.amount)}.` : step !== "working" ? "The work has not started yet." : next.amount ? payment(next) : "Every hour is on an invoice."}</p>
        <dl className="facts">
          {unpaid && <div><dt>Not billed yet</dt><dd>{dollars(next.amount)}</dd></div>}
          <div><dt>Deposit left</dt><dd>{dollars(item.held)}</dd></div>
          {topUp > 0 && <div><dt>Ask the client for</dt><dd>{dollars(topUp)}</dd></div>}
          {last && !unpaid && <div><dt>Last invoice</dt><dd>{dollars(last.amount)}, {formatDate(last.on)}</dd></div>}
        </dl>
        {problem && <p className="bad" role="status">{problem}</p>}
        {unpaid ? (
          <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "invoice paid", id: unpaid.id })}><Receipt /> The client has paid</button>
        ) : next.amount > 0 && (mayLead
          ? <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "invoice" })}><Receipt /> Make the invoice</button>
          : <p className="quiet">{attorney} makes the invoice.</p>)}
      </div>
    </section>
  );
}
