import { Inbox } from "lucide-react";
import Link from "next/link";
import { AreaIcon } from "@/components/AreaIcon";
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

/** So many rows fit on a laptop. */
const FIRST_ROWS = 4;

type InquiryListProps = { rows: InquiryRow[]; selectedId: string; showsAll: boolean };

/** Who wrote, whom they are up against, and how far it is. A row opens in the card beside the list. */
export function InquiryList({ rows, selectedId, showsAll }: InquiryListProps) {
  return (
    <section className="tray inquiries">
      <header>
        <h2><Inbox /> Inquiries</h2>
        <Link href={showsAll ? `/?id=${selectedId}` : `/?all=1&id=${selectedId}`} scroll={false}>{showsAll ? "Show fewer" : `Show all ${rows.length}`}</Link>
      </header>
      <ul className="tray-card">
        {(showsAll ? rows : rows.slice(0, FIRST_ROWS)).map((row) => (
          <li key={row.id}>
            <Link href={`/?${showsAll ? "all=1&" : ""}id=${row.id}`} scroll={false} aria-current={row.id === selectedId || undefined}>
              <Initials name={row.name} />
              <b>{row.name}</b>
              <span><AreaIcon area={row.area} /> {row.against ?? "Not known yet"}</span>
              <time dateTime={row.receivedAt}>{formatMoment(row.receivedAt)}</time>
              <em data-conflict={queueOf(row) === "conflict" || undefined}>{queueOf(row) === "conflict" ? "Possible conflict" : RESULT[row.stage]}</em>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
