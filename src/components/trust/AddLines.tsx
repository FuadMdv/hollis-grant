"use client";

import { useState } from "react";
import { readStatement, type NewLine } from "@/lib/trust";
import { Drawer } from "../Drawer";

type AddLinesProps = { isBusy: boolean; problem: string | null; onClose: () => void; onAdd: (lines: NewLine[]) => void };

/** The statement comes as text from the bank's website. Nothing is added when one line cannot be read. */
export function AddLines({ isBusy, problem, onClose, onAdd }: AddLinesProps) {
  const [text, setText] = useState("");
  const read = readStatement(text);
  const bad = "badLine" in read ? read.badLine : null;
  const count = "lines" in read ? read.lines.length : 0;
  return (
    <Drawer title="Add bank lines" onClose={onClose}>
      <form className="stack" onSubmit={(event) => { event.preventDefault(); if ("lines" in read) onAdd(read.lines); }}>
        <label className="field"><span>Lines of the statement</span><textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={"12/18/2026, 2500.00, Check, Kestrel Row\n12/18/2026, -480.00, Transfer to the office"} /></label>
        <p className="quiet">Date, amount, text. Lines we already have are left out.</p>
        {text.trim() && bad && <p className="bad" role="status">Line {bad} cannot be read.</p>}
        {problem && <p className="bad" role="status">{problem}</p>}
        <button className="btn btn-primary" disabled={isBusy || !count}>{count ? `Add ${count} ${count === 1 ? "line" : "lines"}` : "Add"}</button>
      </form>
    </Drawer>
  );
}
