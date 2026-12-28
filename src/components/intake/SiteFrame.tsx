import { Scale } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** The name of the firm on top, two panes, and the small print. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <header className="site-header">
        <Link className="site-name" href="/intake"><span className="brand-mark"><Scale /></span> Hollis &amp; Grant</Link>
        <p>West Randolph Street, Fulton Market, Chicago</p>
      </header>
      {children}
      <footer className="site-footer">
        <p>This page is general information, not legal advice. Writing to us does not make you a client.</p>
        <p>office@hollisgrant.example</p>
      </footer>
    </div>
  );
}
