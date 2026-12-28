import { matterLine } from "@/lib/conflicts";
import { partyNote } from "@/lib/party";
import { piecesOf, stopsOf, type Piece } from "@/lib/proof";
import type { Hit, MatterRole, Source } from "@/lib/types";

const PLACE: Record<Source, string> = { website: "In the form", email: "In the email", phone: "In the call note" };
const ON_MATTER: Record<MatterRole, string> = { client: "Our client", adverse: "Our opponent", related: "Connected", witness: "Witness" };

/** One match from the name in the inquiry to a name on our matter. The gray words say how each step leads to the next. */
export function Chain({ hit, source }: { hit: Hit; source: Source }) {
  const { matter, matterRole, match, partyRole } = hit;
  const stops = stopsOf(hit);
  return (
    <section>
      <h2>How it matches</h2>
      <ol className="chain">
        <li>
          <small>{PLACE[source]}, {partyNote(partyRole).toLowerCase()}</small>
          <b><Pieces pieces={piecesOf(hit, "left")} /></b>
        </li>
        {stops.map(({ nameId, pieces, reason }, i) => (
          <li key={nameId}>
            <small>{reason}{i === 0 && match.alias && ", another name on file"}</small>
            <b><Pieces pieces={pieces} /></b>
            {i === stops.length - 1 && <p>{ON_MATTER[matterRole]} in {matter.number}. {matterLine(matter)}, {matter.attorney}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The words that differ are underlined, the ones that were not compared are gray. */
const Pieces = ({ pieces }: { pieces: Piece[] }) =>
  pieces.map(({ text, state }, i) => <span key={i} data-state={state}>{i > 0 && " "}<span>{text}</span></span>);
