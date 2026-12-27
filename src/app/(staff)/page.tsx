import type { Metadata } from "next";
import Link from "next/link";
import { ConflictMap } from "@/components/home/ConflictMap";
import { DecisionPane } from "@/components/home/DecisionPane";
import { InquiryList } from "@/components/home/InquiryList";
import { OpenLetter } from "@/components/home/OpenLetter";
import { NewInquiry } from "@/components/inquiry/NewInquiry";
import { formatDay, TODAY } from "@/lib/clock";
import { byQueue, headline, inBox, type Box, type Queue } from "@/lib/queue";
import { service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Inquiries" };

const BOXES: { id: Box; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "conflict", label: "Possible conflicts" },
  { id: "call", label: "OK to call" },
  { id: "pending", label: "Not settled" },
  { id: "finished", label: "Finished" },
];

/** The firm's mail: folders on top, the letters of one folder, and the open letter with its names and the answer. */
export default async function InquiriesPage({ searchParams }: PageProps<"/">) {
  const [{ id, box: asked }, person] = [await searchParams, await currentPerson()];
  const box = BOXES.find((candidate) => candidate.id === asked)?.id ?? "open";
  const all = await service.listInquiries();
  const lettersIn = (name: Box) => all.filter((row) => inBox(row, name));
  const size = (queue: Queue) => lettersIn(queue).length;

  const letters = lettersIn(box).sort(box === "finished" ? (a, b) => b.receivedAt.localeCompare(a.receivedAt) : byQueue);
  const selected = all.find((row) => row.id === id) ?? letters[0] ?? all[0];
  const inquiry = await service.getInquiry(person, selected.id);

  return (
    // A phone shows the list first, and the letter once it is opened.
    <div className="mail" data-view={typeof id === "string" ? "letter" : "list"}>
      <header className="mail-bar">
        <NewInquiry />
        <nav aria-label="Folders">
          {BOXES.map(({ id: name, label }) => (
            <Link key={name} href={name === "open" ? "/" : `/?box=${name}`} aria-current={name === box ? "page" : undefined}>{label} <span>{lettersIn(name).length}</span></Link>
          ))}
        </nav>
        <p>{formatDay(TODAY)}</p>
      </header>
      <section className="mail-list">
        <h1>{headline({ conflict: size("conflict"), call: size("call"), pending: size("pending") })}</h1>
        <InquiryList rows={letters} box={box} selectedId={selected.id} />
      </section>
      <section className="mail-open">
        <OpenLetter inquiry={inquiry} box={box} />
        <ConflictMap inquiry={inquiry} />
        <DecisionPane key={selected.id + inquiry.stage + inquiry.check?.ranAt} inquiry={inquiry} />
      </section>
    </div>
  );
}
