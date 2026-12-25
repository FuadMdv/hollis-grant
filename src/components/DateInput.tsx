"use client";

import { useState } from "react";
import { TODAY, fromUsDate, toUsDate } from "@/lib/clock";

type DateInputProps = { value: string | null; onChange: (date: string | null) => void };

/** A past date typed as MM/DD/YYYY. The browser holds the form back until the date is real. */
export function DateInput({ value, onChange }: DateInputProps) {
  const [text, setText] = useState(value ? toUsDate(value) : "");

  function read(input: HTMLInputElement) {
    const date = fromUsDate(input.value);
    const problem = !input.value.trim() ? "" : !date ? "Write the date as MM/DD/YYYY." : date > TODAY ? "This date is in the future." : "";
    input.setCustomValidity(problem);
    setText(input.value);
    onChange(problem ? null : date);
  }
  return <input className="input" inputMode="numeric" placeholder="MM/DD/YYYY" value={text} onChange={(event) => read(event.target)} />;
}
