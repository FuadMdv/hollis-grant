"use client";

import { ArrowUpRight, Receipt } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { dollars } from "@/lib/case-file";
import { formatDate, formatDay, formatMoment, today } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";
import { Entry, Folders, Mail, OpenHead } from "../Mail";
import { payment } from "../matter/TimeCard";
import { useCaseStep } from "../matter/useCaseStep";

type Box = "all" | "owed" | "low";
const BOXES: { id: Box; label: string; holds: (item: CaseView) => boolean }[] = [
  { id: "all", label: "All clients", holds: () => true },
  { id: "owed", label: "Owe us", holds: ({ owed }) => owed > 0 },
  { id: "low", label: "Deposit running low", holds: ({ topUp }) => topUp > 0 },
];

/** The clients with their money on the left, and the deposit and the next invoice of the chosen one. */
export function BillingDesk({ items }: { items: CaseView[] }) {
  const [boxId, setBoxId] = useState<Box>("all");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const clientsIn = (id: Box) => items.filter(BOXES.find((box) => box.id === id)!.holds);
  const total = (pick: (item: CaseView) => number) => items.reduce((sum, item) => sum + pick(item), 0);
  // An unpaid invoice comes first, then the most work that nobody has billed.
  const shown = clientsIn(boxId).sort((a, b) => b.owed - a.owed || b.next.amount - a.next.amount || a.number.localeCompare(b.number));
  const picked = items.find(({ id }) => id === chosenId);
  const chosen: CaseView | undefined = picked ?? shown[0] ?? items[0];

  return (
    <Mail
      onPhone={picked ? "letter" : "list"}
      bar={<><Folders openId={boxId} onOpen={(id) => { setBoxId(id); setChosenId(null); }} folders={BOXES.map(({ id, label }) => ({ id, label, count: clientsIn(id).length }))} /><p>{formatDay(today())}</p></>}
      title={!items.length ? "No clients yet" : total((item) => item.owed) ? `Clients owe ${dollars(total((item) => item.owed))}` : "Every invoice is paid"}
      open={
        <>
          {chosen && <Account key={chosen.id} item={chosen} onBack={() => setChosenId(null)} />}
          <dl className="totals">
            <div><dt>Not billed yet, all clients</dt><dd>{dollars(total((item) => item.next.amount))}</dd></div>
            <div><dt>Deposits we hold</dt><dd>{dollars(total((item) => item.held))}</dd></div>
          </dl>
          {chosen && <NextInvoice key={`${chosen.id} invoice`} item={chosen} />}
        </>
      }
    >
      <ul>
        {shown.map((item) => (
          <Entry
            key={item.id} isOpen={item === chosen} onOpen={() => setChosenId(item.id)} name={item.client} side={dollars(item.held)}
            line={`${dollars(item.next.amount)} not billed`} state={item.owed ? `Owes ${dollars(item.owed)}` : item.topUp ? "Deposit running low" : "Deposit is fine"} isBad={item.owed > 0}
          />
        ))}
      </ul>
      {!shown.length && <p className="quiet">No clients here.</p>}
    </Mail>
  );
}

/** As many lines as fit on the screen with the sum below them. */
const LINES = 6;

/** The deposit, and under it the next invoice as the client will get it. */
function Account({ item, onBack }: { item: CaseView; onBack: () => void }) {
  const { client, number, attorney, held, deposit, topUp, time, next, invoices: [last] } = item;
  const [showsAll, setShowsAll] = useState(false);
  const oldestFirst = time.toReversed();
  const lines = showsAll ? oldestFirst : oldestFirst.slice(0, LINES);
  return (
    <>
      <OpenHead title={client} note={`${number}, ${attorney}`} back={onBack}>
        <Link className="btn" href={`/matters/${number}`}>Open the matter <ArrowUpRight /></Link>
      </OpenHead>
      <div className="account">
        <div className="deposit">
          <p className="big"><b>{dollars(held)}</b> <small>left of the {dollars(deposit)} deposit</small></p>
          <p className="quiet">{topUp > 0 ? `Ask the client for ${dollars(topUp)}.` : last && `Last invoice ${dollars(last.amount)}, ${formatDate(last.on)}.`}</p>
          <span className="bar" data-low={topUp > 0 || undefined} style={{ "--share": deposit ? Math.min(held / deposit, 1) : 0 } as CSSProperties} />
        </div>
        <h3>{time.length ? "Next invoice" : "Every hour is on an invoice"}</h3>
        {time.length > 0 && (
          <table className="bill">
            <thead><tr><th>Date</th><th>Work</th><th>Hours</th><th>Amount</th></tr></thead>
            <tbody>
              {lines.map(({ id, on, note, person, hours, amount }) => (
                <tr key={id}><td>{formatMoment(on)}</td><td><b>{note}</b><small>{person}</small></td><td>{hours}</td><td>{dollars(amount)}</td></tr>
              ))}
              {lines.length < time.length && <tr><td colSpan={4}><button className="text-button" onClick={() => setShowsAll(true)}>Show {time.length - lines.length} more</button></td></tr>}
            </tbody>
            <tfoot>
              <tr><th colSpan={2}>Total</th><td>{next.hours}</td><td>{dollars(next.amount)}</td></tr>
              {next.fromDeposit > 0 && <tr><th colSpan={3}>Paid from the deposit</th><td>−{dollars(next.fromDeposit)}</td></tr>}
              <tr><th colSpan={3}>The client pays</th><td>{dollars(next.toPay)}</td></tr>
            </tfoot>
          </table>
        )}
      </div>
    </>
  );
}

function NextInvoice({ item: { id, next, invoices, step, mayLead, attorney, owed } }: { item: CaseView }) {
  const { isBusy, problem, take } = useCaseStep(id);
  const unpaid = invoices.find((invoice) => !invoice.paidOn);
  const note = unpaid
    ? `Sent ${formatDate(unpaid.on)}. The deposit paid ${dollars(unpaid.fromDeposit)} of ${dollars(unpaid.amount)}.`
    : step !== "working" ? "The work has not started yet." : next.amount ? payment(next) : "Every hour is on an invoice.";
  return (
    <section className="answer" aria-label="Invoice">
      <header data-tone={unpaid ? "conflict" : undefined}>
        <h2><Receipt /> {unpaid ? `${dollars(owed)} not paid` : `Next invoice, ${dollars(next.amount)}`}</h2>
        <p>{note}</p>
        {problem && <p className="bad" role="status">{problem}</p>}
      </header>
      {unpaid
        ? <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "invoice paid", id: unpaid.id })}>The client has paid</button>
        : next.amount > 0 && (mayLead
          ? <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "invoice" })}>Make the invoice</button>
          : <p className="quiet">{attorney} makes the invoice.</p>)}
    </section>
  );
}
