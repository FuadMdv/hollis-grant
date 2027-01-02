import { ArrowLeft, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DatesCard } from "@/components/matter/DatesCard";
import { MoneyCard } from "@/components/matter/MoneyCard";
import { StartCard } from "@/components/matter/StartCard";
import { TimeCard } from "@/components/matter/TimeCard";
import { PartyList } from "@/components/matters/PartyList";
import { Mail, OpenHead } from "@/components/Mail";
import { formatDate } from "@/lib/clock";
import { AREA_LABEL } from "@/lib/types";
import { cases, service } from "@/server";
import { currentPerson } from "@/server/session";
import type { MatterView } from "@/server/views";

export const metadata: Metadata = { title: "Matter" };

export default async function MatterPage({ params }: PageProps<"/matters/[number]">) {
  const [{ number }, person] = [await params, await currentPerson()];
  const item = await cases.find(person, number);
  const [matters, deadlines] = await Promise.all([service.listMatters(), cases.deadlines(person)]);
  const matter = matters.find((one) => one.number === number);
  if (!matter) notFound();
  if (!item) return <ClosedMatter matter={matter} />;
  const isWorking = item.step === "working";

  return (
    <Mail
      onPhone="both"
      bar={<><Link className="btn" href="/matters"><ArrowLeft /> All matters</Link><p>{number}</p></>}
      title={item.title}
      open={
        <>
          {isWorking ? <TimeCard item={item} /> : <StartCard item={item} />}
          <DatesCard matterId={item.id} deadlines={deadlines.filter((deadline) => deadline.number === number)} />
        </>
      }
    >
      <p className="quiet">{AREA_LABEL[item.area]}, {item.attorney}</p>
      {(item.topUp > 0 || item.invoices.length > 0) && <MoneyCard item={item} />}
      <People matter={matter} />
    </Mail>
  );
}

/** The work and the money are done. The names stay, because a conflict check still looks at them. */
function ClosedMatter({ matter }: { matter: MatterView }) {
  const { number, title, area, attorney, openedOn, closedOn } = matter;
  return (
    <Mail
      onPhone="both"
      bar={<><Link className="btn" href="/matters"><ArrowLeft /> All matters</Link><p>{number}</p></>}
      title={title}
      open={
        <>
          <OpenHead title={`Closed ${formatDate(closedOn!)}`} note="Conflict checks still look at its names." back="/matters" />
          <dl className="facts closed-facts">
            <div><dt>Opened</dt><dd>{formatDate(openedOn)}</dd></div>
            <div><dt>Practice area</dt><dd>{AREA_LABEL[area]}</dd></div>
            <div><dt>Attorney</dt><dd>{attorney}</dd></div>
          </dl>
        </>
      }
    >
      <People matter={matter} />
    </Mail>
  );
}

const People = ({ matter }: { matter: MatterView }) => (
  <section className="tray people"><h2><Users /> People</h2><PartyList parties={matter.parties} /></section>
);
