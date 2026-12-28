import { Entry } from "@/components/Mail";
import { formatMoment } from "@/lib/clock";
import { boxLink, queueOf, type Box } from "@/lib/queue";
import type { Stage } from "@/lib/workflow";
import type { InquiryRow } from "@/server/views";

const RESULT: Record<Stage, string> = {
  waiting: "Please confirm",
  unchecked: "Not checked",
  unread: "Names missing",
  cleared: "OK to call",
  waived: "OK to call",
  declined: "Declined",
  opened: "Matter opened",
};

type InquiryListProps = { rows: InquiryRow[]; box: Box; selectedId: string };

/** The letters of one folder: who wrote, whom they are up against, and how far we got. */
export function InquiryList({ rows, box, selectedId }: InquiryListProps) {
  if (rows.length === 0) return <p className="quiet">No letters here.</p>;
  return (
    <ul>
      {rows.map((row) => {
        const isConflict = queueOf(row) === "conflict";
        return (
          <Entry
            key={row.id} href={boxLink(box, row.id)} isOpen={row.id === selectedId} name={row.name} side={formatMoment(row.receivedAt)}
            line={row.against ? `Against ${row.against}` : "Other side not known"} state={isConflict ? "Possible conflict" : RESULT[row.stage]} isBad={isConflict}
          />
        );
      })}
    </ul>
  );
}
