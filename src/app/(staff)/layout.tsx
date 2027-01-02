import { CalendarClock, FolderClosed, Inbox, Landmark, Receipt, Scale, ScrollText, UsersRound } from "lucide-react";
import { PersonSwitch } from "@/components/PersonSwitch";
import { Shell } from "@/components/Shell";
import { SignOut } from "@/components/sign-in/SignOut";
import { queueOf } from "@/lib/queue";
import { service } from "@/server";
import { PEOPLE, SWITCHABLE } from "@/server/people";
import { currentPerson, isDemo } from "@/server/session";
import "./staff.css";
import "./home.css";
import "./inquiry.css";
import "./matters.css";
import "./log.css";
import "./cases.css";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const person = await currentPerson();
  const open = (await service.listInquiries()).filter((row) => queueOf(row)).length;
  const people = PEOPLE.filter(({ id }) => SWITCHABLE.includes(id));
  const items = [
    { href: "/", label: "Inbox", icon: <Inbox />, count: open },
    { href: "/matters", label: "Matters", icon: <FolderClosed /> },
    { href: "/people", label: "People", icon: <UsersRound /> },
    { href: "/deadlines", label: "Dates", icon: <CalendarClock /> },
    { href: "/billing", label: "Billing", icon: <Receipt /> },
    { href: "/trust", label: "Trust", icon: <Landmark /> },
    ...(person.role === "paralegal" ? [] : [{ href: "/log", label: "Log", icon: <ScrollText /> }]),
  ];
  return (
    <Shell company="Hollis & Grant" mark={<Scale />} items={items} person={isDemo() ? <PersonSwitch person={person} people={people} /> : <SignOut name={person.name} />}>
      {children}
    </Shell>
  );
}
