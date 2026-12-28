"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AREA_LABEL, AREAS, type Area, type Kind } from "@/lib/types";
import { AreaIcon } from "../AreaIcon";
import { DateInput } from "../DateInput";
import { send, useAction } from "../useAction";

const AREA_NOTE: Record<Area, string> = {
  employment: "Let go, not paid, or treated unfairly",
  business: "A customer or partner broke their word",
  real_estate: "A sale, a lease or a repair went wrong",
};

type OtherSide = { key: number; name: string; kind: Kind };
const MAX_NAMES = 5;

export function IntakeForm() {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  const [otherSide, setOtherSide] = useState<OtherSide[]>([{ key: 0, name: "", kind: "company" }]);
  const [eventDate, setEventDate] = useState<string | null>(null);

  const changeName = (key: number, changes: Partial<OtherSide>) =>
    setOtherSide(otherSide.map((party) => (party.key === key ? { ...party, ...changes } : party)));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      const { reference } = await send<{ reference: string }>("POST", "/api/intake", {
        name: form.get("name"),
        email: form.get("email"),
        area: form.get("area"),
        otherSide: otherSide.map(({ name, kind }) => ({ name, kind })),
        eventDate,
        text: form.get("text"),
        understands: form.get("understands") === "on",
        website: form.get("website"),
      });
      router.push(`/intake/sent?ref=${reference}`);
    });
  }

  return (
    <form className="site-form" onSubmit={submit}>
      <div className="site-pair">
        <label className="field"><span>Your full name</span><input className="input" name="name" autoComplete="off" required minLength={2} maxLength={120} /></label>
        <label className="field"><span>Email</span><input className="input" name="email" type="email" autoComplete="off" required maxLength={200} /></label>
      </div>

      <fieldset>
        <legend>What is it about?</legend>
        <div className="site-choices">
          {AREAS.map((area) => (
            <label key={area}>
              <input type="radio" name="area" value={area} required />
              <AreaIcon area={area} /><b>{AREA_LABEL[area]}</b><small>{AREA_NOTE[area]}</small>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Who is on the other side?</legend>
        <p>Every person and company you know of, with the full name if you have it.</p>
        {otherSide.map((party) => (
          <div className="site-name-row" key={party.key}>
            <input className="input" aria-label="Name of the other side" value={party.name} required minLength={2} maxLength={120} onChange={(e) => changeName(party.key, { name: e.target.value })} />
            <select aria-label="Company or person" value={party.kind} onChange={(e) => changeName(party.key, { kind: e.target.value as Kind })}>
              <option value="company">Company</option>
              <option value="person">Person</option>
            </select>
            {otherSide.length > 1 && (
              <button type="button" className="btn" aria-label={`Remove ${party.name || "this name"}`} onClick={() => setOtherSide(otherSide.filter((other) => other !== party))}><X /></button>
            )}
          </div>
        ))}
        {otherSide.length < MAX_NAMES && (
          <button type="button" className="btn" onClick={() => setOtherSide([...otherSide, { key: Math.max(...otherSide.map((p) => p.key)) + 1, name: "", kind: "person" }])}>
            <Plus /> Add another name
          </button>
        )}
      </fieldset>

      <label className="field"><span>When did it happen? <small>If you remember</small></span><DateInput value={null} onChange={setEventDate} /></label>
      <label className="field"><span>What happened, in a few sentences</span><textarea name="text" rows={6} required minLength={20} maxLength={3000} /></label>

      {/* People never see this field. A program that fills in everything gives itself away. */}
      <label className="site-trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>

      <p>This is a demo of a made-up firm. Please use made-up names and details.</p>
      <label className="site-consent"><input type="checkbox" name="understands" required />I understand that this note does not make me a client of the firm.</label>
      <div className="site-send">
        <button className="btn btn-primary" disabled={isBusy}>Send to the firm</button>
        {problem && <p className="bad" role="status">{problem}</p>}
      </div>
    </form>
  );
}
