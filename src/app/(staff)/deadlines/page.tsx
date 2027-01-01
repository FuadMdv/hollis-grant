import type { Metadata } from "next";
import { DeadlineDesk } from "@/components/deadlines/DeadlineDesk";
import { workingWeeks } from "@/lib/calendar";
import { today } from "@/lib/clock";
import { cases } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Dates" };

export default async function DeadlinesPage() {
  const deadlines = await cases.deadlines(await currentPerson());
  return <DeadlineDesk deadlines={deadlines} weeks={workingWeeks(today(), 2)} />;
}
