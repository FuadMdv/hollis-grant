const STEPS = [
  { title: "We check the names", text: "A lawyer cannot act against their own client. So we compare the names you give us with our records first." },
  { title: "A lawyer reads your note", text: "They see whether this is something we do, and which dates matter." },
  { title: "We call or write to you", text: "You hear from us either way. If we cannot help, we say so." },
];

/** What happens to a note after it is sent. */
export function Steps() {
  return <ol className="site-steps">{STEPS.map(({ title, text }) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>;
}
