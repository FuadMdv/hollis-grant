import type { Hit, Party } from "@/lib/types";

type CheckedNamesProps = { hits: Hit[]; parties: Party[]; chosenId: string; onChoose: (hitId: string) => void };

/** Every match, and the names without one. A row shows its match in the steps above. */
export function CheckedNames({ hits, parties, chosenId, onChoose }: CheckedNamesProps) {
  const unmatched = parties.filter((party) => !hits.some((hit) => hit.partyId === party.id));
  return (
    <section className="card checked">
      <table className="table">
        <thead><tr><th>In the inquiry</th><th>Our matter</th><th>Result</th></tr></thead>
        <tbody>
          {hits.map(({ id, partyName, matter, concern }) => (
            <tr key={id} aria-selected={id === chosenId}>
              <td><button onClick={() => onChoose(id)}>{partyName}</button></td>
              <td>{matter.title}</td>
              <td data-conflict={concern !== "known" || undefined}>{concern === "known" ? "Known to us" : "Possible conflict"}</td>
            </tr>
          ))}
          {unmatched.map(({ id, name }) => <tr key={id}><td>{name}</td><td /><td className="quiet">Not on file</td></tr>)}
        </tbody>
      </table>
    </section>
  );
}
