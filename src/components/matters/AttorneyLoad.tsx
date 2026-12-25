import { Users } from "lucide-react";
import type { CSSProperties } from "react";
import { Initials } from "@/components/Initials";
import type { MatterView } from "@/server/views";

type AttorneyLoadProps = { matters: MatterView[]; attorney: string | null; onAttorney: (name: string) => void };

/** Open matters per attorney, the busiest first. Pressing a name narrows the table. */
export function AttorneyLoad({ matters, attorney, onAttorney }: AttorneyLoadProps) {
  const load = [...new Set(matters.map((matter) => matter.attorney))]
    .map((name) => ({ name, open: matters.filter((matter) => matter.isOpen && matter.attorney === name).length }))
    .sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
  const most = Math.max(...load.map(({ open }) => open), 1);
  return (
    <section className="tray load">
      <h2><Users /> Open by attorney</h2>
      <ul className="tray-card">
        {load.map(({ name, open }) => (
          <li key={name}>
            <button aria-pressed={name === attorney} onClick={() => onAttorney(name)} style={{ "--share": open / most } as CSSProperties}>
              <Initials name={name} />
              <span>{name}</span>
              <b>{open}</b>
              <i aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
