import { AreaIcon } from "@/components/AreaIcon";
import type { Metadata } from "next";
import Image from "next/image";
import { IntakeForm } from "@/components/intake/IntakeForm";
import { SiteFooter, SiteHeader } from "@/components/intake/SiteFrame";
import { Steps } from "@/components/intake/Steps";

export const metadata: Metadata = {
  title: "Talk to a lawyer",
  description: "A Chicago law firm for problems at work, in business and with property.",
};

const AREAS = [
  { area: "employment", title: "Employment", text: "You were let go, not paid, or treated unfairly at work." },
  { area: "business", title: "Business disputes", text: "A customer, a supplier or a partner did not keep their word." },
  { area: "real_estate", title: "Real estate", text: "A sale, a lease or a repair has gone wrong." },
] as const;

export default function IntakePage() {
  return (
    <div className="site">
      <SiteHeader />
      <main>
        <section className="site-hero">
          <h1>When it matters who is on your side</h1>
          <div>
            <p>Hollis & Grant is a Chicago law firm of twelve. We help people with trouble at work, in business and with property.</p>
            <a className="btn btn-primary" href="#write">Tell us what happened</a>
          </div>
        </section>
        <div className="site-photo">
          <Image src="https://images.unsplash.com/photo-1494522855154-9297ac14b55f?w=2000&q=75" alt="Downtown Chicago" fill priority sizes="100vw" />
        </div>

        <section className="site-section" id="areas">
          <h2>What we do</h2>
          <dl className="site-areas">
            {AREAS.map(({ area, title, text }) => <div key={area}><dt><AreaIcon area={area} /> {title}</dt><dd>{text}</dd></div>)}
          </dl>
        </section>

        <section className="site-section" id="next">
          <h2>What happens after you write</h2>
          <Steps />
        </section>

        <section className="site-section site-write" id="write">
          <div>
            <h2>Tell us what happened</h2>
            <p>Please do not send confidential details or documents yet. Until we have checked the names and agreed to help, we are not your lawyers.</p>
          </div>
          <IntakeForm />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
