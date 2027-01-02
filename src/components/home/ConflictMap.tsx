import { Mail } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { MapNode, MapRow } from "@/lib/conflict-map";
import type { Check } from "@/lib/types";

const ROW = 88;
const FAN = 48;

type ConflictMapProps = {
  /** Who wrote the letter. */
  from: string;
  rows: MapRow[];
  /** Null while nothing was compared yet. */
  searched: Check["searched"] | null;
};

/** The letter opened up: a line runs from it to every name, and on through our file to the matter it touches. */
export const ConflictMap = ({ from, rows, searched }: ConflictMapProps) => (
  <LineMap
    label="Names in the letter and on our file" rows={rows} end={searched ? "Not on our file" : "Not checked yet"}
    start={<><Mail /><b>{from}</b><small>{rows.length ? `${new Set(rows.map(({ name }) => name)).size} names` : "Names missing"}</small></>}
  >
    {searched && `Compared with ${searched.names} names on ${searched.matters} matters`}
  </LineMap>
);

type LineMapProps = { label: string; start: ReactNode; rows: MapRow[]; /** What stands where a line finds no matter. */ end: string; children: ReactNode };

/** A card on the left with a line to every row, and each row leading to a matter. */
export function LineMap({ label, start, rows, end, children }: LineMapProps) {
  const height = Math.max(rows.length, 1) * ROW;
  const middle = height / 2;
  const isSerious = (concern: string | null) => concern !== null && concern !== "known";
  // Red lines are drawn last, so a gray one never crosses over them.
  const lines = rows.map((row, i) => ({ id: row.id, y: i * ROW + ROW / 2, isRed: isSerious(row.concern) })).sort((a, b) => Number(a.isRed) - Number(b.isRed));

  return (
    <section className="map" aria-label={label}>
      <p className="map-letter">{start}</p>
      <svg className="map-fan" width={FAN} height={height} aria-hidden="true">
        {lines.map(({ id, y, isRed }) => <path key={id} data-red={isRed || undefined} d={`M0 ${middle} C${FAN / 2} ${middle} ${FAN / 2} ${y} ${FAN} ${y}`} />)}
      </svg>
      <ol>
        {rows.map(({ id, name, note, concern, way, matter }) => (
          <li key={id} data-red={isSerious(concern) || undefined}>
            <Node name={name} note={note} />
            {way.map((node) => <Node key={node.name} {...node} />)}
            {matter && <Link className="map-node" href={`/matters/${matter.number}`}><b>{matter.number}</b><small>{matter.attorney}</small></Link>}
            {!matter && <p className="map-end">{end}</p>}
          </li>
        ))}
      </ol>
      {children && <p className="map-searched">{children}</p>}
    </section>
  );
}

const Node = ({ name, note }: MapNode) => <p className="map-node"><b>{name}</b><small>{note}</small></p>;
