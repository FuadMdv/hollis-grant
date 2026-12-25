"use client";

import { ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Person } from "@/lib/types";
import { Initials } from "./Initials";
import { send, useAction } from "./useAction";

/** Shows who is working. The select lies invisibly over the row, so the whole row opens it. */
export function PersonSwitch({ person, people }: { person: Person; people: Person[] }) {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  return (
    <label className="person" title="Example people, pick one">
      <Initials name={person.name} />
      <span className="person-name"><b>{person.name}</b><small>{problem ?? person.role[0].toUpperCase() + person.role.slice(1)}</small></span>
      <ChevronsUpDown />
      <select
        aria-label="Work as another example person"
        value={person.id}
        disabled={isBusy}
        onChange={(event) => {
          const personId = event.target.value;
          run(async () => {
            await send("POST", "/api/session", { personId });
            router.refresh();
          });
        }}
      >
        {people.map(({ id, name, role }) => <option key={id} value={id}>{name}, {role}</option>)}
      </select>
    </label>
  );
}
