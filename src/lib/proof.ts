import { REASONS } from "./names";
import type { Hit } from "./types";

/** How the person or company on the matter belongs to the matched name. Keys are the words of `Hit.via.link`. */
const RELATION: Record<string, string> = {
  owns: "Owned by it", "owned by": "Owns it", runs: "Run by them", "run by": "Runs it", spouse: "Spouse",
};

/** A name cut into the pieces that were compared. */
export type Piece = { text: string; state: "same" | "changed" | "ignored" };

/** One name on file that a match leads through. `reason` says how the name before it leads here. */
export type Stop = { nameId: string; pieces: Piece[]; reason: string };

export const piecesOf = ({ match }: Hit, side: "left" | "right"): Piece[] =>
  match.columns.map((column) => ({ text: column[side], state: column.state })).filter(({ text }) => text);

/** The way from a name in the inquiry to the name on our matter, in one or two stops. */
export function stopsOf(hit: Hit): Stop[] {
  const stops: Stop[] = [{ nameId: hit.recordId, pieces: piecesOf(hit, "right"), reason: REASONS[hit.match.reason] }];
  if (hit.via) stops.push({ nameId: hit.via.recordId, pieces: [{ text: hit.via.name, state: "same" }], reason: RELATION[hit.via.link] });
  return stops;
}
