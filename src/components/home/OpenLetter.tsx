import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Initials } from "@/components/Initials";
import { OpenHead } from "@/components/Mail";
import { Letter } from "@/components/inquiry/Letter";
import { formatMoment } from "@/lib/clock";
import { boxLink, type Box } from "@/lib/queue";
import type { InquiryView } from "@/server/views";

const SOURCE = { website: "website form", email: "email", phone: "phone, our note" };

/** The letter as it came, with every name that was compared with our file marked in it. */
export function OpenLetter({ inquiry, box }: { inquiry: InquiryView; box: Box }) {
  const { id, title, contactName, contactEmail, source, receivedAt, text, parties, check } = inquiry;
  return (
    <article className="open-letter">
      <OpenHead title={title} back={boxLink(box)}>
        <Link className="btn" href={`/inquiries/${id}`}>Full inquiry <ArrowUpRight /></Link>
      </OpenHead>
      <div className="open-from">
        <Initials name={contactName} />
        <p><b>{contactName}</b><small>{contactEmail ?? "No email"}</small></p>
        <small>{formatMoment(receivedAt)}, {SOURCE[source]}</small>
      </div>
      <Letter text={text} names={parties.map(({ name }) => name)} activeName={check?.hits[0]?.partyName ?? null} />
    </article>
  );
}
