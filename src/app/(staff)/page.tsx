import { FileWarning, Hourglass, Phone } from "lucide-react";
import type { Metadata } from "next";
import { DecisionCard } from "@/components/home/DecisionCard";
import { Figure } from "@/components/home/Figure";
import { InquiryList } from "@/components/home/InquiryList";
import { MonthChart } from "@/components/home/MonthChart";
import { Initials } from "@/components/Initials";
import { NewInquiry } from "@/components/inquiry/NewInquiry";
import { PageHead } from "@/components/ui";
import { formatDay, formatSpan, TODAY } from "@/lib/clock";
import { median } from "@/lib/intake-months";
import { byQueue, headline, queueOf, type Queue } from "@/lib/queue";
import { service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage({ searchParams }: PageProps<"/">) {
  const [{ id, all: showsAll }, person] = [await searchParams, await currentPerson()];
  const [all, months, times] = await Promise.all([service.listInquiries(), service.intakeByMonth(), service.decisionTimes()]);
  const open = all.filter((row) => queueOf(row)).sort(byQueue);
  const finished = all.filter((row) => !queueOf(row)).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const rows = [...open, ...finished];
  const inQueue = (queue: Queue) => open.filter((row) => queueOf(row) === queue);
  const [conflicts, calls] = [inQueue("conflict"), inQueue("call")];

  const selected = rows.find((row) => row.id === id) ?? rows[0];
  const inquiry = await service.getInquiry(person, selected.id);
  const usual = median(times);
  const sameDay = times.filter((minutes) => minutes < 24 * 60).length;

  return (
    <div className="home">
      <PageHead
        title={`Good morning, ${person.name.split(" ")[0]}`}
        note={`${formatDay(TODAY)}. ${headline({ conflict: conflicts.length, call: calls.length, pending: inQueue("pending").length })}.`}
      >
        <NewInquiry />
      </PageHead>
      <div className="morning">
        <Figure icon={<FileWarning />} label="Possible conflicts" value={conflicts.length} note={`of ${open.length} open`}><Faces rows={conflicts} /></Figure>
        <Figure icon={<Phone />} label="OK to call" value={calls.length} note={calls.length === 1 ? calls[0].name : "people"}><Faces rows={calls} /></Figure>
        <Figure icon={<Hourglass />} label="Time to decide" value={usual === null ? "None yet" : formatSpan(usual)} note={`${sameDay} of ${times.length} within a day`} />
        <MonthChart months={months} />
        <DecisionCard key={selected.id + inquiry.stage + inquiry.check?.ranAt} inquiry={inquiry} />
        <InquiryList rows={rows} selectedId={selected.id} showsAll={showsAll === "1"} />
      </div>
    </div>
  );
}

const Faces = ({ rows }: { rows: { id: string; name: string }[] }) => (
  <span className="faces">{rows.slice(0, 4).map(({ id, name }) => <Initials key={id} name={name} />)}</span>
);
