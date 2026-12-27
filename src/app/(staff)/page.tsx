import { ChevronLeft, ChevronRight, List } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConflictMap } from "@/components/home/ConflictMap";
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

/** One letter at a time: its names traced through our file, and beside it the letter and the answer. `?all` lists them all. */
export default async function InquiriesPage({ searchParams }: PageProps<"/">) {
  const [{ id, all: showsAll }, person] = [await searchParams, await currentPerson()];
  const all = await service.listInquiries();
  const open = all.filter((row) => queueOf(row)).sort(byQueue);
  const finished = all.filter((row) => !queueOf(row)).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const size = (queue: Queue) => open.filter((row) => queueOf(row) === queue).length;

  const selected = all.find((row) => row.id === id) ?? open[0] ?? finished[0];
  const inquiry = await service.getInquiry(person, selected.id);
  const isList = showsAll !== undefined;

  return (
    // A phone has no room for the map first: it starts with the list until a letter is opened.
    <div className="inbox" data-view={isList ? "list" : typeof id === "string" ? "letter" : "start"}>
      <section className="inbox-map">
        <PageHead title={headline({ conflict: size("conflict"), call: size("call"), pending: size("pending") })} note={formatDay(TODAY)}>
          <Link className="btn" href={isList ? "/" : "/?all"}><List /> {isList ? "Back to the map" : "All letters"}</Link>
          <NewInquiry />
        </PageHead>
        <InquiryList open={open} finished={finished} selectedId={selected.id} />
        <ConflictMap inquiry={inquiry} />
        {!isList && <Pager ids={open.map((row) => row.id)} current={selected.id} />}
      </section>
      <aside className="inbox-letter">
        <OpenLetter inquiry={inquiry} />
        <DecisionPane key={selected.id + inquiry.stage + inquiry.check?.ranAt} inquiry={inquiry} />
      </aside>
    </div>
  );
}

/** Steps through the open letters. A finished one is not among them. */
function Pager({ ids, current }: { ids: string[]; current: string }) {
  const index = ids.indexOf(current);
  if (index < 0) return null;
  const step = (to: number, label: string, Icon: typeof ChevronLeft) =>
    ids[to] ? <Link href={`/?id=${ids[to]}`} aria-label={label}><Icon /></Link> : <span aria-hidden="true"><Icon /></span>;
  return (
    <nav className="pager" aria-label="Open letters">
      {step(index - 1, "Previous letter", ChevronLeft)}
      {index + 1} of {ids.length}
      {step(index + 1, "Next letter", ChevronRight)}
    </nav>
  );
}
