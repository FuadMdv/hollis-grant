import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Initials } from "./Initials";

type MailProps = {
  /** The main button and the folders. */
  bar: ReactNode;
  title: string;
  /** The list under the title. */
  children: ReactNode;
  /** What lies open on the right. */
  open: ReactNode;
  /** A phone shows the list, or what was opened from it, or both one after the other. */
  onPhone: "list" | "letter" | "both";
};

/** Every staff screen has the shape of a mailbox: folders on top, a list on the left, the open item on the right. */
export function Mail({ bar, title, children, open, onPhone }: MailProps) {
  return (
    <div className="mail" data-view={onPhone}>
      <header className="mail-bar">{bar}</header>
      <section className="mail-list"><h1>{title}</h1>{children}</section>
      <section className="mail-open">{open}</section>
    </div>
  );
}

/** A folder either has an address or changes the list in place. */
type Folder<Id> = { id: Id; label: string; count: number; href?: string };
type FoldersProps<Id> = { folders: Folder<Id>[]; openId: Id; onOpen?: (id: Id) => void };

export function Folders<Id extends string>({ folders, openId, onOpen }: FoldersProps<Id>) {
  return (
    <nav aria-label="Folders">
      {folders.map(({ id, label, count, href }) =>
        href
          ? <Link key={id} href={href} aria-current={id === openId ? "page" : undefined}>{label} <span>{count}</span></Link>
          : <button key={id} aria-current={id === openId || undefined} onClick={() => onOpen?.(id)}>{label} <span>{count}</span></button>,
      )}
    </nav>
  );
}

type EntryProps = {
  name: string;
  /** Stands across from the name: a time or an amount. */
  side?: ReactNode;
  line: string;
  state: string;
  /** Red, for what needs an answer. */
  isBad?: boolean;
  isOpen: boolean;
  href?: string;
  onOpen?: () => void;
};

/** One line of the list: a person, what it is about, and how it stands. */
export function Entry({ name, side, line, state, isBad, isOpen, href, onOpen }: EntryProps) {
  const content = (
    <>
      <Initials name={name} />
      <p><b>{name}</b>{side && <time>{side}</time>}</p>
      <span>{line}</span>
      <em data-conflict={isBad || undefined}>{state}</em>
    </>
  );
  return (
    <li>
      {href
        ? <Link href={href} scroll={false} aria-current={isOpen || undefined}>{content}</Link>
        : <button aria-current={isOpen || undefined} onClick={onOpen}>{content}</button>}
    </li>
  );
}

type OpenHeadProps = { title: string; note?: ReactNode; back: string | (() => void); children?: ReactNode };

/** The name of the open item. The way back shows on a phone only. */
export function OpenHead({ title, note, back, children }: OpenHeadProps) {
  const label = <><ArrowLeft /> Back</>;
  return (
    <header className="open-head">
      {typeof back === "string" ? <Link className="btn open-back" href={back}>{label}</Link> : <button className="btn open-back" onClick={back}>{label}</button>}
      <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
      {children}
    </header>
  );
}
