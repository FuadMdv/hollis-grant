import type { Metadata } from "next";
import { PeopleDesk } from "@/components/people/PeopleDesk";
import { peopleRecord } from "@/server";
import { currentPerson } from "@/server/session";
import "./people.css";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage() {
  const person = await currentPerson();
  return <PeopleDesk names={await peopleRecord.list()} mayRemove={person.role === "partner"} />;
}
