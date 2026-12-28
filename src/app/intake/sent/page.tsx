import type { Metadata } from "next";
import Link from "next/link";
import { SiteFrame } from "@/components/intake/SiteFrame";
import { Steps } from "@/components/intake/Steps";

export const metadata: Metadata = { title: "We have your note" };

export default async function SentPage({ searchParams }: PageProps<"/intake/sent">) {
  const { ref } = await searchParams;
  // The number comes from the address bar, so only the shape we hand out is shown.
  const reference = typeof ref === "string" && /^HG-\d{4,8}$/.test(ref) ? ref : null;
  return (
    <SiteFrame>
      <main className="site-pane">
        <h1>We have your note</h1>
        <p className="site-lead">{reference && <>Your reference is <b>{reference}</b>. </>}We are not your lawyers yet, so please watch your own deadlines until you hear from us.</p>
        <Link className="btn" href="/intake">Back to the site</Link>
      </main>
      <section className="site-pane site-word">
        <h2>What happens now</h2>
        <Steps />
      </section>
    </SiteFrame>
  );
}
