"use client";

import { Check, Circle, Copy, FileSignature } from "lucide-react";
import { useState } from "react";
import { dollars, type CaseStep } from "@/lib/case-file";
import { formatDate } from "@/lib/clock";
import type { CaseView } from "@/server/case-views";
import { Drawer } from "../Drawer";
import { useCaseStep } from "./useCaseStep";

const ORDER: CaseStep[] = ["letter", "signature", "deposit"];

/** Letter, signature, deposit. Nobody works on the matter before all three are there. */
export function StartCard({ item }: { item: CaseView }) {
  const [isReading, setReading] = useState(false);
  const { isBusy, problem, take } = useCaseStep(item.id);
  const { step, deposit, letterSentOn, letterSignedOn, mayLead } = item;
  const steps = [
    { title: "Send the letter", done: letterSentOn && `Sent ${formatDate(letterSentOn)}`, now: mayLead ? "The rates and the deposit are filled in" : `${item.attorney} sends it` },
    { title: "Get it signed", done: letterSignedOn && `Signed ${formatDate(letterSignedOn)}`, now: `Waiting for ${item.client}` },
    { title: `Receive the ${dollars(deposit)} deposit`, done: null, now: "Then the work can start" },
  ];
  const current = ORDER.indexOf(step);
  return (
    <section className="tray start">
      <h2><FileSignature /> Before we start</h2>
      <div className="tray-card">
        <ol>
          {steps.map(({ title, done, now }, i) => (
            <li key={title} aria-current={i === current ? "step" : undefined} data-done={i < current || undefined}>
              {i < current ? <Check /> : <Circle />}
              <p><b>{title}</b><small>{done || (i === current ? now : "Not yet")}</small></p>
            </li>
          ))}
        </ol>
        {problem && <p className="bad" role="status">{problem}</p>}
        <div className="actions">
          {step === "signature" && <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "sign letter" })}><Check /> The client has signed</button>}
          {step === "deposit" && <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "deposit" })}><Check /> The deposit is here</button>}
          <button className={step === "letter" ? "btn btn-primary" : "btn"} onClick={() => setReading(true)}><FileSignature /> Read the letter</button>
        </div>
      </div>
      {isReading && (
        <Drawer title="Letter to the client" onClose={() => setReading(false)}>
          <p className="paper">{item.letter}</p>
          <LetterActions text={item.letter} canMark={step === "letter" && mayLead} isBusy={isBusy} onSent={() => take({ do: "send letter" }, () => setReading(false))} />
        </Drawer>
      )}
    </section>
  );
}

function LetterActions({ text, canMark, isBusy, onSent }: { text: string; canMark: boolean; isBusy: boolean; onSent: () => void }) {
  const [isCopied, setCopied] = useState(false);
  return (
    <div className="actions">
      {canMark && <button className="btn btn-primary" disabled={isBusy} onClick={onSent}><Check /> I have sent it</button>}
      <button className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}>{isCopied ? <Check /> : <Copy />} {isCopied ? "Copied" : "Copy"}</button>
    </div>
  );
}
