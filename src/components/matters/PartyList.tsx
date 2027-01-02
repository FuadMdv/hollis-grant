import type { MatterView } from "@/server/views";

export const PARTY_LABEL = { client: "Client", adverse: "Other side", related: "Connected", witness: "Witness" };

export const PartyList = ({ parties }: Pick<MatterView, "parties">) => (
  <ul className="names">
    {parties.map(({ name, role, also }) => (
      <li key={name}>
        <small>{PARTY_LABEL[role]}</small>
        <b>{name}</b>
        {also.map((line) => <p key={line}>{line}</p>)}
      </li>
    ))}
  </ul>
);
