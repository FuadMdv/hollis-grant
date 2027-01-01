import type { Metadata } from "next";
import { Download } from "lucide-react";
import Link from "next/link";
import { LogDecision, LogEntry } from "@/components/log/LogEntry";
import { LogList, logLink, type LogBox } from "@/components/log/LogList";
import { MonthChart } from "@/components/log/MonthChart";
import { Folders, Mail } from "@/components/Mail";
import { formatSpan } from "@/lib/clock";
import { median } from "@/lib/intake-months";
import { service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Conflict log" };

const BOXES: { id: LogBox; label: string }[] = [
  { id: "all", label: "All" },
  { id: "waiting", label: "To decide" },
  { id: "clear", label: "Cleared" },
  { id: "waive", label: "Waived" },
  { id: "decline", label: "Declined" },
];

/** The conflict log: every check, and the chosen one written out for the ethics file. */
export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const person = await currentPerson();
  if (person.role === "paralegal") return <Closed />;

  const { entry: entryId, box: asked } = await searchParams;
  const [rows, months, times] = await Promise.all([service.listLog(person), service.intakeByMonth(), service.decisionTimes()]);
  const box = BOXES.find(({ id }) => id === asked)?.id ?? "all";
  const checksIn = (name: LogBox) => rows.filter(({ decision }) => name === "all" || (decision?.outcome ?? "waiting") === name);
  const shown = checksIn(box).toSorted((a, b) => Number(Boolean(a.decision)) - Number(Boolean(b.decision)));
  const chosen = rows.find((row) => row.id === entryId) ?? shown.at(0) ?? rows.at(0);
  const waiting = checksIn("waiting").length;
  const usual = median(times);

  return (
    <Mail
      onPhone={typeof entryId === "string" ? "letter" : "list"}
      bar={
        <>
          {person.role === "partner" && <a className="btn" href="/api/log/export" download><Download /> Export</a>}
          <Folders openId={box} folders={BOXES.map(({ id, label }) => ({ id, label, count: checksIn(id).length, href: logLink(id) }))} />
          {usual !== null && <p>A decision usually takes {formatSpan(usual).replace(" ", "\u00a0")}</p>}
        </>
      }
      title={!rows.length ? "No checks yet" : waiting ? `${waiting} ${waiting === 1 ? "check waits" : "checks wait"} for a decision` : "Every check is decided"}
      open={chosen && <><LogEntry row={chosen} back={logLink(box)} /><MonthChart months={months} /><LogDecision row={chosen} /></>}
    >
      <LogList rows={shown} box={box} chosenId={chosen?.id ?? null} />
    </Mail>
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
