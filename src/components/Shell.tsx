"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** `icon` is a rendered element, so a server component can pass the menu in. */
export type NavItem = { href: string; label: string; icon: ReactNode; count?: number; onPhone?: boolean };

type ShellProps = { company: string; place: string; mark: ReactNode; items: NavItem[]; person: ReactNode; children: ReactNode };

export function Shell({ company, place, mark, items, person, children }: ShellProps) {
  const path = usePathname();
  const isOpen = (href: string) => (href === "/" ? path === "/" || path.startsWith("/inquiries") : path.startsWith(href));

  const links = items.map(({ href, label, icon, count, onPhone = true }) => {
    const content = <><i>{icon}</i>{label}{count ? <span>{count}</span> : null}</>;
    // The public website has its own look, so it opens in its own tab.
    return href === "/intake" ? (
      <a key={href} href={href} target="_blank" className="nav-item" data-wide-only={!onPhone || undefined}>{content}</a>
    ) : (
      <Link key={href} href={href} className="nav-item" aria-current={isOpen(href) ? "page" : undefined}>{content}</Link>
    );
  });

  return (
    <div className="app">
      {/* On a phone this column becomes the bar at the top, and the menu moves to the bottom. */}
      <aside className="side">
        <div className="brand">
          <span className="brand-mark">{mark}</span>
          <div><b>{company}</b><small>{place}</small></div>
        </div>
        <nav className="nav">{links}</nav>
        {person}
      </aside>
      <main className="main"><div className="page">{children}</div></main>
    </div>
  );
}
