import type { Hit } from "@/lib/types";

type MatchesProps = { hits: Hit[]; chosenId: string; onChoose: (hitId: string) => void };

/** Every match on our file. Pressing one shows how it was made. */
export function Matches({ hits, chosenId, onChoose }: MatchesProps) {
  return (
    <section>
      <h2>{hits.length === 1 ? "One match" : `${hits.length} matches`}</h2>
      <ul className="matches">
        {hits.map(({ id, partyName, matter, concern }) => (
          <li key={id}>
            <button aria-pressed={id === chosenId} onClick={() => onChoose(id)}>
              <b>{partyName}</b><span>{matter.number}</span>
              <small>{matter.title}</small>
              <small data-conflict={concern !== "known" || undefined}>{concern === "known" ? "Known to us" : "Possible conflict"}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
