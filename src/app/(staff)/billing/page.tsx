import { Clock, PiggyBank, Receipt } from "lucide-react";
import type { Metadata } from "next";
import { BillingDesk } from "@/components/billing/BillingDesk";
import { Figure } from "@/components/home/Figure";
import { PageHead } from "@/components/ui";
import { dollars, hoursOf } from "@/lib/case-file";
import { cases } from "@/server";
import type { CaseView } from "@/server/case-views";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  const items = await cases.list(await currentPerson());
  const total = (pick: (item: CaseView) => number) => items.reduce((sum, item) => sum + pick(item), 0);
  const owing = items.filter((item) => item.owed).length;
  const low = items.filter((item) => item.topUp).length;
  return (
    <>
      <PageHead title="Billing" note="Hours, invoices and deposits of every open matter." />
      <div className="billing">
        <Figure icon={<Clock />} label="Not billed yet" value={dollars(total((item) => item.next.amount))} note={hoursOf(total((item) => item.next.hours))} />
        <Figure icon={<Receipt />} label="Clients owe" value={dollars(total((item) => item.owed))} note={`${owing} ${owing === 1 ? "client" : "clients"}`} />
        <Figure icon={<PiggyBank />} label="Deposits we hold" value={dollars(total((item) => item.held))} note={`${low} running low`} />
        <BillingDesk items={items} />
      </div>
    </>
  );
}
