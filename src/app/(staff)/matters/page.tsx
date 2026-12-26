import type { Metadata } from "next";
import { MattersDesk } from "@/components/matters/MattersDesk";
import { cases, service } from "@/server";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Matters" };

export default async function MattersPage() {
  const [matters, dates] = await Promise.all([service.listMatters(), cases.deadlines(await currentPerson())]);
  return <MattersDesk matters={matters} dates={dates.filter((date) => !date.doneOn)} />;
}
