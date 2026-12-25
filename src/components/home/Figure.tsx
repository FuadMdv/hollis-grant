import type { ReactNode } from "react";

type FigureProps = { icon: ReactNode; label: string; value: ReactNode; note: string; children?: ReactNode };

/** One number on a white card inside a gray tray. */
export function Figure({ icon, label, value, note, children }: FigureProps) {
  return (
    <section className="tray figure">
      <h2>{icon} {label}</h2>
      <div className="tray-card">
        <p><b>{value}</b> <small>{note}</small></p>
        {children}
      </div>
    </section>
  );
}
