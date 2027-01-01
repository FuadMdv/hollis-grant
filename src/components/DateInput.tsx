"use client";

import { useState } from "react";
import { today, fromUsDate, toUsDate } from "@/lib/clock";

type DateInputProps = { value: string | null; onChange: (date: string | null) => void; allows?: "past" | "future" };

/** A date up to today, or from today on, typed as MM/DD/YYYY. The browser holds the form back until the date is real. */
export function DateInput({ value, onChange, allows = "past" }: DateInputProps) {
  const [text, setText] = useState(value ? toUsDate(value) : "");

  function read(input: HTMLInputElement) {
    const date = fromUsDate(input.value);
    const problem = !input.value.trim() ? "" : !date ? "Write the date as MM/DD/YYYY." : allows === "past" && date > today() ? "This date is in the future." : allows === "future" && date < today() ? "This date has passed." : "";
    input.setCustomValidity(problem);
    setText(input.value);
    onChange(problem ? null : date);
  }
  return <input className="input" inputMode="numeric" placeholder="MM/DD/YYYY" value={text} onChange={(event) => read(event.target)} />;
}
