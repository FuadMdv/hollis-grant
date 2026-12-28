import type { Metadata } from "next";
import { BillingDesk } from "@/components/billing/BillingDesk";
import { cases } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  const items = await cases.list(await currentPerson());
  return <BillingDesk items={items} />;
}
