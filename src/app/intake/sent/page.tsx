import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/intake/SiteFrame";
import { Steps } from "@/components/intake/Steps";

export const metadata: Metadata = { title: "We have your note" };

export default async function SentPage({ searchParams }: PageProps<"/intake/sent">) {
  const { ref } = await searchParams;
  // The number comes from the address bar, so only the shape we hand out is shown.
  const reference = typeof ref === "string" && /^HG-\d{4,8}$/.test(ref) ? ref : null;
  return (
    <div className="site">
      <SiteHeader />
      <main className="site-sent">
        <h1>We have your note</h1>
        <div>
          {reference && <p>Your reference is <b>{reference}</b>.</p>}
          <p>We are not your lawyers yet, so please watch your own deadlines until you hear from us.</p>
          <Link className="btn" href="/intake">Back to the site</Link>
        </div>
        <Steps />
      </main>
      <SiteFooter />
    </div>
  );
}
