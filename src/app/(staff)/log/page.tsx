import type { Metadata } from "next";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { LogEntry } from "@/components/log/LogEntry";
import { LogCards } from "@/components/log/LogCards";
import { MonthChart } from "@/components/log/MonthChart";
import { PageHead } from "@/components/ui";
import { formatSpan } from "@/lib/clock";
import { median } from "@/lib/intake-months";
import { service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Conflict log" };

export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const person = await currentPerson();
  if (person.role === "paralegal") return <Closed />;

  const { entry: entryId } = await searchParams;
  const [rows, months, times] = await Promise.all([service.listLog(person), service.intakeByMonth(), service.decisionTimes()]);
  const usual = median(times);
  const chosen = rows.find((row) => row.id === entryId) ?? rows[0];
  const waiting = rows.filter((row) => !row.decision).length;

  return (
    <>
      <PageHead title={waiting ? `${waiting} ${waiting === 1 ? "check waits" : "checks wait"} for a decision` : "Every check is decided"} note={`${rows.length} checks in the log.${usual === null ? "" : ` A decision usually takes ${formatSpan(usual).replace(" ", "\u00a0")}.`}`}>
        {person.role === "partner" && <a className="btn" href="/api/log/export" download><Download /> Export</a>}
      </PageHead>
      <div className="ledger" data-chosen={typeof entryId === "string" || undefined}>
        <LogCards rows={rows} chosenId={chosen.id} />
        <div className="ledger-entry">
          <Link className="btn ledger-back" href="/log"><ArrowLeft /> All checks</Link>
          <LogEntry row={chosen} />
        </div>
      </div>
      <MonthChart months={months} />
    </>
  );
}

/** The menu does not lead a paralegal here, but a link from a colleague can. */
function Closed() {
  return (
    <div className="log-closed">
      <h1>The conflict log is for attorneys</h1>
      <p>The outcome of every check stands on its inquiry.</p>
      <Link className="btn btn-primary" href="/">See the inquiries</Link>
    </div>
  );
}
