import type { Metadata } from "next";
import { DeadlineDesk } from "@/components/deadlines/DeadlineDesk";
import { PageHead } from "@/components/ui";
import { workingWeeks } from "@/lib/calendar";
import { TODAY } from "@/lib/clock";
import { cases } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Dates" };

export default async function DeadlinesPage() {
  const deadlines = await cases.deadlines(await currentPerson());
  const open = deadlines.filter(({ doneOn }) => !doneOn);
  const today = open.filter(({ on }) => on === TODAY).length;
  const unconfirmed = open.filter(({ confirmedBy }) => !confirmedBy).length;
  return (
    <>
      <PageHead title={unconfirmed ? `${unconfirmed} ${unconfirmed === 1 ? "date" : "dates"} to confirm` : "Every date is confirmed"} note={`${today || "Nothing"} due today.`} />
      <DeadlineDesk deadlines={deadlines} weeks={workingWeeks(TODAY, 4)} />
    </>
  );
}
