import { Mail } from "lucide-react";
import Link from "next/link";
import { mapOf, type MapNode } from "@/lib/conflict-map";
import type { InquiryView } from "@/server/views";

const ROW = 124;
const FAN = 56;

/** The letter opened up: a line runs from it to every name, and on through our file to the matter it touches. */
export function ConflictMap({ inquiry: { contactName, parties, check } }: { inquiry: InquiryView }) {
  const rows = mapOf(parties, check);
  const height = Math.max(rows.length, 1) * ROW;
  const middle = height / 2;
  const isSerious = (concern: string | null) => concern !== null && concern !== "known";
  // Red lines are drawn last, so a gray one never crosses over them.
  const lines = rows.map((row, i) => ({ id: row.partyId, y: i * ROW + ROW / 2, isRed: isSerious(row.concern) })).sort((a, b) => Number(a.isRed) - Number(b.isRed));

  return (
    <section className="map" aria-label="Names in the letter and on our file">
      <p className="map-letter"><Mail /><b>{contactName}</b><small>{rows.length ? `${rows.length} names` : "Names missing"}</small></p>
      <svg className="map-fan" width={FAN} height={height} aria-hidden="true">
        {lines.map(({ id, y, isRed }) => <path key={id} data-red={isRed || undefined} d={`M0 ${middle} C${FAN / 2} ${middle} ${FAN / 2} ${y} ${FAN} ${y}`} />)}
      </svg>
      <ol>
        {rows.map(({ partyId, name, note, concern, way, matter }) => (
          <li key={partyId} data-red={isSerious(concern) || undefined}>
            <Node name={name} note={note} />
            {way.map((node) => <Node key={node.name} {...node} />)}
            {matter && <Link className="map-node" href={`/matters/${matter.number}`}><b>{matter.number}</b><small>{matter.attorney}</small></Link>}
            {!matter && <p className="map-end">{check ? "Not on our file" : "Not checked yet"}</p>}
          </li>
        ))}
      </ol>
      {check && <p className="map-searched">Compared with {check.searched.names} names on {check.searched.matters} matters</p>}
    </section>
  );
}

const Node = ({ name, note }: MapNode) => <p className="map-node"><b>{name}</b><small>{note}</small></p>;
