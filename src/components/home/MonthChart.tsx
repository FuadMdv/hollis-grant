"use client";

import { ChartColumn } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { scaleTop, type MonthCount } from "@/lib/intake-months";

const nameOf = (month: string, length: "short" | "long") =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-US", { month: length, timeZone: "UTC" });

const STEPS = [1, 0.5, 0];

/** Inquiries of the year by month, with the possible conflicts beside them. Pressing a month shows its numbers. */
export function MonthChart({ months }: { months: MonthCount[] }) {
  const [chosen, setChosen] = useState(months[months.length - 1].month);
  const shown = months.find(({ month }) => month === chosen)!;
  const top = scaleTop(months);
  const total = months.reduce((sum, { inquiries }) => sum + inquiries, 0);
  const heightOf = (count: number) => ({ "--share": count / top }) as CSSProperties;
  return (
    <section className="tray months">
      <header>
        <h2><ChartColumn /> Inquiries this year</h2>
        <ul className="months-key"><li>Received</li><li>Possible conflict</li></ul>
      </header>
      <div className="tray-card">
        <p className="months-total"><b>{total}</b> <small>people asked us for help</small>
          <span>{nameOf(shown.month, "long")}: <b>{shown.inquiries}</b> received, <b>{shown.conflicts}</b> possible {shown.conflicts === 1 ? "conflict" : "conflicts"}</span>
        </p>
        <div className="months-plot">
          <ul className="months-scale" aria-hidden="true">{STEPS.map((step) => <li key={step}>{top * step}</li>)}</ul>
          <div className="months-columns">
            {months.map(({ month, inquiries, conflicts }) => (
              <button
                key={month} type="button" aria-pressed={month === chosen} onClick={() => setChosen(month)}
                aria-label={`${nameOf(month, "long")}: ${inquiries} inquiries, ${conflicts} possible conflicts`}
              >
                <span className="months-pair">
                  <i style={heightOf(inquiries)} />
                  <i style={heightOf(conflicts)} />
                </span>
                <span className="months-name">{nameOf(month, "short")}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
