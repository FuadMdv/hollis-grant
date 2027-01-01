"use client";

import { ArrowUpRight, Receipt } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { dollars, hoursOf } from "@/lib/case-file";
import { formatDate, formatDay, today } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";
import { Entry, Folders, Mail, OpenHead } from "../Mail";
import { DepositFill } from "../matter/DepositFill";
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

function Account({ item, onBack }: { item: CaseView; onBack: () => void }) {
  const { client, number, attorney, held, deposit, topUp, time, next, invoices: [last] } = item;
  const [workId, setWorkId] = useState<string | null>(null);
  const work = time.find(({ id }) => id === workId);
  return (
    <>
      <OpenHead title={client} note={`${number}, ${attorney}`} back={onBack}>
        <Link className="btn" href={`/matters/${number}`}>Open the matter <ArrowUpRight /></Link>
      </OpenHead>
      <div className="account">
        <p className="big"><b>{dollars(held)}</b> <small>left of the {dollars(deposit)} deposit</small></p>
        {time.length > 0 && <DepositFill time={time} held={held} chosenId={workId} onChoose={setWorkId} />}
        <p className="quiet">{work ? `${work.note}. ${work.person}, ${hoursOf(work.hours)}, ${dollars(work.amount)}.` : time.length ? "The work that is not on an invoice yet, laid into the deposit." : "Every hour is on an invoice."}</p>
        <dl className="facts">
          <div><dt>Not billed yet</dt><dd>{dollars(next.amount)}, {hoursOf(next.hours)}</dd></div>
          {topUp > 0 && <div><dt>Ask the client for</dt><dd>{dollars(topUp)}</dd></div>}
          {last && <div><dt>Last invoice</dt><dd>{dollars(last.amount)}, {formatDate(last.on)}</dd></div>}
        </dl>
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
