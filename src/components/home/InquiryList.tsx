import Link from "next/link";
import { Initials } from "@/components/Initials";
import { formatMoment } from "@/lib/clock";
import { queueOf } from "@/lib/queue";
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

type InquiryListProps = { open: InquiryRow[]; finished: InquiryRow[]; selectedId: string };

/** Everyone who wrote, open letters first. */
export function InquiryList({ open, finished, selectedId }: InquiryListProps) {
  return (
    <nav className="letters" aria-label="Inquiries">
      <h2>Open <span>{open.length}</span></h2>
      <Rows rows={open} selectedId={selectedId} />
      <h2>Finished <span>{finished.length}</span></h2>
      <Rows rows={finished} selectedId={selectedId} />
    </nav>
  );
}

function Rows({ rows, selectedId }: { rows: InquiryRow[]; selectedId: string }) {
  return (
    <ul>
      {rows.map((row) => {
        const isConflict = queueOf(row) === "conflict";
        return (
          <li key={row.id}>
            <Link href={`/?id=${row.id}`} scroll={false} aria-current={row.id === selectedId || undefined}>
              <Initials name={row.name} />
              <p><b>{row.name}</b><time dateTime={row.receivedAt}>{formatMoment(row.receivedAt)}</time></p>
              <span>{row.against ? `Against ${row.against}` : "Other side not known"}</span>
              <em data-conflict={isConflict || undefined}>{isConflict ? "Possible conflict" : RESULT[row.stage]}</em>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
