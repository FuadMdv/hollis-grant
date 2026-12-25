"use client";

import { FolderPlus, SearchCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { Outcome } from "@/lib/types";
import type { InquiryView } from "@/server/views";
import { send, useAction } from "../useAction";
import { DecisionChoices, DecisionForm } from "./Decision";

/** What can be done with an inquiry now: run the check, decide on it, or open a matter. `returnTo` is the page to stay on. */
export function NextStep({ inquiry, returnTo }: { inquiry: InquiryView; returnTo: string }) {
  const { id, stage, mayDecide } = inquiry;
  if (stage === "waiting") return <Decide inquiry={inquiry} returnTo={returnTo} />;
  if (stage === "unchecked") return <PostButton url={`/api/inquiries/${id}/check`}><SearchCheck /> Run the check</PostButton>;
  if ((stage === "cleared" || stage === "waived") && mayDecide) {
    return <PostButton url={`/api/inquiries/${id}/matter`}><FolderPlus /> Open a matter</PostButton>;
  }
  return null;
}

function Decide({ inquiry: { id, attorney, mayDecide, check }, returnTo }: { inquiry: InquiryView; returnTo: string }) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [hit] = check!.hits;
  if (!mayDecide) return <p>{attorney} decides on this inquiry.</p>;
  return (
    <>
      {/* With a serious match the usual answer is to decline, otherwise it is to clear. */}
      <DecisionChoices chosen={outcome} main={hit?.concern === "high" ? "decline" : "clear"} canWaive={Boolean(hit)} onChoose={setOutcome} />
      {outcome && <DecisionForm key={outcome} inquiryId={id} outcome={outcome} isReasonOptional={!hit} returnTo={returnTo} />}
    </>
  );
}

function PostButton({ url, children }: { url: string; children: ReactNode }) {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  return (
    <>
      {problem && <p className="bad" role="status">{problem}</p>}
      <button className="btn btn-primary" disabled={isBusy} onClick={() => run(async () => { await send("POST", url); router.refresh(); })}>{children}</button>
    </>
  );
}
