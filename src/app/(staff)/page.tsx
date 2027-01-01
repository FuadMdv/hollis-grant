import type { Metadata } from "next";
import { ConflictMap } from "@/components/home/ConflictMap";
import { DecisionPane } from "@/components/home/DecisionPane";
import { InquiryList } from "@/components/home/InquiryList";
import { OpenLetter } from "@/components/home/OpenLetter";
import { NewInquiry } from "@/components/inquiry/NewInquiry";
import { Folders, Mail } from "@/components/Mail";
import { formatDay, today } from "@/lib/clock";
import { mapOf } from "@/lib/conflict-map";
import { boxLink, byQueue, headline, inBox, type Box, type Queue } from "@/lib/queue";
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
  const folders = BOXES.map(({ id: name, label }) => ({ id: name, label, count: lettersIn(name).length, href: boxLink(name) }));
  const bar = <><NewInquiry /><Folders folders={folders} openId={box} /><p>{formatDay(today())}</p></>;
  const selected = all.find((row) => row.id === id) ?? letters[0] ?? all[0];
  // A firm on its first day.
  if (!selected) return <Mail onPhone="list" bar={bar} title="No inquiries yet" open={null}><p className="quiet">Add the first email or call note.</p></Mail>;

  const inquiry = await service.getInquiry(person, selected.id);
  return (
    <Mail
      onPhone={typeof id === "string" ? "letter" : "list"}
      bar={bar}
      title={headline({ conflict: size("conflict"), call: size("call"), pending: size("pending") })}
      open={
        <>
          <OpenLetter inquiry={inquiry} box={box} />
          <ConflictMap from={inquiry.contactName} rows={mapOf(inquiry.parties, inquiry.check)} searched={inquiry.check?.searched ?? null} />
          <DecisionPane key={selected.id + inquiry.stage + inquiry.check?.ranAt} inquiry={inquiry} returnTo={`/?id=${selected.id}`} />
        </>
      }
    >
      <InquiryList rows={letters} box={box} selectedId={selected.id} />
    </Mail>
  );
}
