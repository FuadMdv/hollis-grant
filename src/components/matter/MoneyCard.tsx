"use client";

import { Check, PiggyBank } from "lucide-react";
import type { CSSProperties } from "react";
import { dollars } from "@/lib/case-file";
import { formatDate } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";
import { useCaseStep } from "./useCaseStep";

/** The client's money we hold, and the invoices it paid for. */
export function MoneyCard({ item: { id, held, deposit, topUp, invoices } }: { item: CaseView }) {
  const { isBusy, problem, take } = useCaseStep(id);
  return (
    <section className="tray money">
      <h2><PiggyBank /> Deposit</h2>
      <div className="tray-card">
        <p className="big"><b>{dollars(held)}</b> <small>left of {dollars(deposit)}</small></p>
        <Bar share={held / deposit} isLow={topUp > 0} />
        {topUp > 0 && (
          <div className="ask">
            <p>Ask the client for {dollars(topUp)}.</p>
            <button className="btn" disabled={isBusy} onClick={() => take({ do: "deposit" })}><Check /> It is here</button>
          </div>
        )}
        <ul className="lines">
          {invoices.map((invoice) => {
            const rest = invoice.amount - invoice.fromDeposit;
            return (
              <li key={invoice.id}>
                <p><b>Invoice, {formatDate(invoice.on)}</b><small>{!rest ? "Paid from the deposit" : invoice.paidOn ? "Paid" : `${dollars(rest)} still to pay`}</small></p>
                {invoice.paidOn ? <span>{dollars(invoice.amount)}</span> : <button className="btn" disabled={isBusy} onClick={() => take({ do: "invoice paid", id: invoice.id })}><Check /> Paid</button>}
              </li>
            );
          })}
        </ul>
        {problem && <p className="bad" role="status">{problem}</p>}
      </div>
    </section>
  );
}

export const Bar = ({ share, isLow }: { share: number; isLow: boolean }) => (
  <span className="bar" data-low={isLow || undefined} style={{ "--share": Math.min(1, share) } as CSSProperties} />
);
