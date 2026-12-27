import { ArrowLeft, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DatesCard } from "@/components/matter/DatesCard";
import { MoneyCard } from "@/components/matter/MoneyCard";
import { StartCard } from "@/components/matter/StartCard";
import { TimeCard } from "@/components/matter/TimeCard";
import { PartyList } from "@/components/matters/MatterDrawer";
import { PageHead } from "@/components/ui";
import { AREA_LABEL } from "@/lib/types";
import { cases, service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Matter" };

export default async function MatterPage({ params }: PageProps<"/matters/[number]">) {
  const [{ number }, person] = [await params, await currentPerson()];
  const item = await cases.find(person, number);
  if (!item) notFound();
  const [matters, deadlines] = await Promise.all([service.listMatters(), cases.deadlines(person)]);
  const { parties } = matters.find((matter) => matter.number === number)!;
  const isWorking = item.step === "working";

  return (
    <>
      <PageHead title={item.title} note={`${number}. ${AREA_LABEL[item.area]}. ${item.attorney} is responsible.`}>
        <Link className="btn" href="/matters"><ArrowLeft /> All matters</Link>
      </PageHead>
      <div className="case">
        {isWorking && <TimeCard item={item} />}
        <div>
          {!isWorking && <StartCard item={item} />}
          <DatesCard matterId={item.id} deadlines={deadlines.filter((deadline) => deadline.number === number)} />
        </div>
        <div>
          {(item.topUp > 0 || item.invoices.length > 0) && <MoneyCard item={item} />}
          <section className="tray people"><h2><Users /> People</h2><div className="tray-card"><PartyList parties={parties} /></div></section>
        </div>
      </div>
    </>
  );
}
