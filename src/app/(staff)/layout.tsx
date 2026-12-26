import { CalendarClock, FolderClosed, Globe, Inbox, Receipt, Scale, ScrollText } from "lucide-react";
import { PersonSwitch } from "@/components/PersonSwitch";
import { Shell } from "@/components/Shell";
import { queueOf } from "@/lib/queue";
import { service } from "@/server";
import { PEOPLE, SWITCHABLE } from "@/server/people";
import { currentPerson } from "@/server/session";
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
    { href: "/", label: "Inquiries", icon: <Inbox />, count: open },
    { href: "/matters", label: "Matters", icon: <FolderClosed /> },
    { href: "/deadlines", label: "Dates", icon: <CalendarClock /> },
    { href: "/billing", label: "Billing", icon: <Receipt /> },
    ...(person.role === "paralegal" ? [] : [{ href: "/log", label: "Conflict log", icon: <ScrollText /> }]),
    { href: "/intake", label: "Website form", icon: <Globe />, onPhone: false },
  ];
  return (
    <Shell company="Hollis & Grant" place="Law firm, Chicago" mark={<Scale />} items={items} person={<PersonSwitch person={person} people={people} />}>
      {children}
    </Shell>
  );
}
