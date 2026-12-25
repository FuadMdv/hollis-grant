"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Drawer } from "../Drawer";
import { send, useAction } from "../useAction";

/** For inquiries that arrive by email or phone. The website form adds its own. */
export function NewInquiry() {
  const router = useRouter();
  const [isOpen, setOpen] = useState(false);
  const { isBusy, problem, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { source: form.get("source"), contactName: form.get("contactName"), contactEmail: form.get("contactEmail") || null, text: form.get("text") };
    run(async () => {
      const { id } = await send<{ id: string }>("POST", "/api/inquiries", body);
      router.push(`/inquiries/${id}`);
    });
  }

  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}><Plus /> New inquiry</button>
      {isOpen && (
        <Drawer title="New inquiry" onClose={() => setOpen(false)}>
          <form className="stack" onSubmit={submit}>
            <label className="field"><span>It came by</span>
              <select name="source"><option value="email">Email</option><option value="phone">Phone</option></select>
            </label>
            <label className="field"><span>Name</span><input className="input" name="contactName" required minLength={2} maxLength={120} /></label>
            <label className="field"><span>Email, if you have it</span><input className="input" name="contactEmail" type="email" maxLength={200} /></label>
            <label className="field"><span>The email or your call note</span><textarea name="text" rows={9} required minLength={20} maxLength={8000} /></label>
            {problem && <p className="bad" role="status">{problem}</p>}
            <button className="btn btn-primary" disabled={isBusy}><Plus /> Add inquiry</button>
          </form>
        </Drawer>
      )}
    </>
  );
}
