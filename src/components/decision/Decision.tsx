"use client";

import { Check, FileSignature, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Outcome } from "@/lib/types";
import { send, useAction } from "../useAction";

const CHOICES = [
  { outcome: "clear", label: "Clear", icon: <Check />, meaning: "It is not the same party, or it does not matter." },
  { outcome: "waive", label: "Waive", icon: <FileSignature />, meaning: "There is a conflict, and both sides agreed in writing." },
  { outcome: "decline", label: "Decline", icon: <X />, meaning: "We tell them that we cannot help." },
] as const;

type ChoicesProps = { chosen: Outcome | null; main: Outcome; canWaive: boolean; onChoose: (outcome: Outcome | null) => void };

/** The three answers an attorney can give, the usual one as the main button. Pressing one only opens its form; the form records it. */
export function DecisionChoices({ chosen, main, canWaive, onChoose }: ChoicesProps) {
  const usual = main === "decline" ? "btn btn-conflict" : "btn btn-primary";
  const possible = CHOICES.filter(({ outcome }) => canWaive || outcome !== "waive");
  // The main button stands last, at the edge of the page.
  const ordered = [...possible.filter(({ outcome }) => outcome !== main), ...possible.filter(({ outcome }) => outcome === main)];
  return (
    <div className="choices" role="group" aria-label="Your decision">
      {ordered.map(({ outcome, label, icon }) => (
        <button
          key={outcome}
          type="button"
          className={outcome === main ? usual : "choice-quiet"}
          aria-pressed={chosen === outcome}
          onClick={() => onChoose(chosen === outcome ? null : outcome)}
        >
          {icon} {label}
        </button>
      ))}
    </div>
  );
}

type FormProps = { inquiryId: string; outcome: Outcome; isReasonOptional: boolean; returnTo: string };

export function DecisionForm({ inquiryId, outcome, isReasonOptional, returnTo }: FormProps) {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  const [reason, setReason] = useState("");
  const [consentFrom, setConsentFrom] = useState("");
  const { meaning } = CHOICES.find((choice) => choice.outcome === outcome)!;

  const record = () =>
    run(async () => {
      await send("POST", `/api/inquiries/${inquiryId}/decision`, { outcome, reason, consentFrom: outcome === "waive" ? consentFrom : null });
      // The inquiry stays on screen with its decision, instead of giving way to the next one.
      router.replace(returnTo, { scroll: false });
      router.refresh();
    });

  return (
    <form className="decision-form" onSubmit={(event) => { event.preventDefault(); record(); }}>
      <label className="field">
        <span>Reason for the conflict log{isReasonOptional && outcome === "clear" && ", optional"}</span>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={2} autoFocus />
      </label>
      {outcome === "waive" && (
        <label className="field">
          <span>Who gave written consent</span>
          <input className="input" value={consentFrom} onChange={(e) => setConsentFrom(e.target.value)} maxLength={200} />
        </label>
      )}
      <button className="btn btn-primary" disabled={isBusy}>Record decision</button>
      <p className={problem ? "bad" : "quiet"} role="status">{problem ?? `${meaning} This cannot be changed later.`}</p>
    </form>
  );
}
