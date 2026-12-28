import type { Metadata } from "next";
import { IntakeForm } from "@/components/intake/IntakeForm";
import { SiteFrame } from "@/components/intake/SiteFrame";
import { Steps } from "@/components/intake/Steps";

export const metadata: Metadata = {
  title: "Talk to a lawyer",
  description: "A Chicago law firm for problems at work, in business and with property.",
};

export default function IntakePage() {
  return (
    <SiteFrame>
      <section className="site-pane site-word">
        <h1>When it matters who is on your side</h1>
        <p className="site-lead">Hollis &amp; Grant is a Chicago law firm of twelve. We help people with trouble at work, in business and with property.</p>
        <Steps />
      </section>
      <main className="site-pane">
        <h2>Tell us what happened</h2>
        <p className="site-lead">Please leave out confidential details and documents. Until we have checked the names and agreed to help, we are not your lawyers.</p>
        <IntakeForm />
      </main>
    </SiteFrame>
  );
}
