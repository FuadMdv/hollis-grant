import { formatDate } from "@/lib/clock";
import { AREA_LABEL } from "@/lib/types";
import type { MatterView } from "@/server/views";
import { Drawer } from "../Drawer";

const ROLE = { client: "Client", adverse: "Other side", related: "Connected", witness: "Witness" };

export function MatterDrawer({ matter, onClose }: { matter: MatterView; onClose: () => void }) {
  const { number, title, parties, openedOn, closedOn, area, attorney } = matter;
  return (
    <Drawer title={number} onClose={onClose}>
      <h3 className="drawer-title">{title}</h3>
      <PartyList parties={parties} />
      <dl className="facts">
        <div><dt>Opened</dt><dd>{formatDate(openedOn)}</dd></div>
        {closedOn && <div><dt>Closed</dt><dd>{formatDate(closedOn)}</dd></div>}
        <div><dt>Practice area</dt><dd>{AREA_LABEL[area]}</dd></div>
        <div><dt>Attorney</dt><dd>{attorney}</dd></div>
      </dl>
    </Drawer>
  );
}

export const PartyList = ({ parties }: Pick<MatterView, "parties">) => (
  <ul className="drawer-names">
    {parties.map(({ name, role, also }) => (
      <li key={name}>
        <small>{ROLE[role]}</small>
        <b>{name}</b>
        {also.map((line) => <p key={line}>{line}</p>)}
      </li>
    ))}
  </ul>
);
