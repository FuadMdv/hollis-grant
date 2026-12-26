import type { Metadata } from "next";
import { DecisionPane } from "@/components/home/DecisionPane";
import { InquiryList } from "@/components/home/InquiryList";
import { OpenLetter } from "@/components/home/OpenLetter";
import { NewInquiry } from "@/components/inquiry/NewInquiry";
import { PageHead } from "@/components/ui";
import { formatDay, TODAY } from "@/lib/clock";
import { byQueue, headline, queueOf, type Queue } from "@/lib/queue";
import { service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Inquiries" };

/** Works like a mailbox: the letters, the open one, and whether the firm may answer it. */
export default async function InquiriesPage({ searchParams }: PageProps<"/">) {
  const [{ id }, person] = [await searchParams, await currentPerson()];
  const all = await service.listInquiries();
  const open = all.filter((row) => queueOf(row)).sort(byQueue);
  const finished = all.filter((row) => !queueOf(row)).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const size = (queue: Queue) => open.filter((row) => queueOf(row) === queue).length;

  const selected = all.find((row) => row.id === id) ?? open[0] ?? finished[0];
  const inquiry = await service.getInquiry(person, selected.id);

  return (
    <div className="inbox">
      <PageHead title={headline({ conflict: size("conflict"), call: size("call"), pending: size("pending") })} note={formatDay(TODAY)}>
        <NewInquiry />
      </PageHead>
      {/* On a phone the letters give way to the one that was opened. */}
      <div className="mail" data-opened={typeof id === "string" || undefined}>
        <InquiryList open={open} finished={finished} selectedId={selected.id} />
        <OpenLetter inquiry={inquiry} />
        <DecisionPane key={selected.id + inquiry.stage + inquiry.check?.ranAt} inquiry={inquiry} />
      </div>
    </div>
  );
}
