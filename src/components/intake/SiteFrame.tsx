import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="site-name" href="/intake">Hollis & Grant</Link>
      <nav>
        <Link href="/intake#areas">What we do</Link>
        <Link href="/intake#next">How it works</Link>
        <Link href="/intake#write">Write to us</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <p className="site-name">Hollis & Grant</p>
        <p>West Randolph Street, Fulton Market, Chicago</p>
        <p>office@hollisgrant.example</p>
      </div>
      <div>
        <p>This page is general information, not legal advice. Writing to us does not make you a client.</p>
        <p>Photo: Unsplash</p>
      </div>
    </footer>
  );
}
