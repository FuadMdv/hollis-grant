import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { AreaIcon } from "@/components/AreaIcon";
import { Initials } from "@/components/Initials";
import { Letter } from "@/components/inquiry/Letter";
import { formatMoment } from "@/lib/clock";
import { AREA_LABEL } from "@/lib/types";
import type { InquiryView } from "@/server/views";

const SOURCE = { website: "From the website form", email: "By email", phone: "By phone, our note" };

/** The letter as it came, with every name that was compared with our file marked in it. */
export function OpenLetter({ inquiry: { id, title, contactName, contactEmail, source, receivedAt, text, parties, check, area } }: { inquiry: InquiryView }) {
  const hit = check?.hits[0];
  return (
    <article className="mail-letter">
      <Link className="btn mail-back" href="/"><ArrowLeft /> All inquiries</Link>
      <header>
        <Initials name={contactName} />
        <p><b>{contactName}</b><small>{contactEmail ?? "No email"}</small></p>
        <p><time dateTime={receivedAt}>{formatMoment(receivedAt)}</time><small>{SOURCE[source]}</small></p>
      </header>
      <h2>{title}</h2>
      <Letter text={text} names={parties.map(({ name }) => name)} activeName={hit?.partyName ?? null} />
      <footer>
        <span><AreaIcon area={area} /> {area ? AREA_LABEL[area] : "Area not known"}</span>
        <Link href={`/inquiries/${id}`}>Open the full inquiry <ArrowUpRight /></Link>
      </footer>
    </article>
  );
}
