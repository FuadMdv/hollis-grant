import { BookOpenText, MessageSquare, Users } from "lucide-react";

const STEPS = [
  { icon: <Users />, title: "We check the names", text: "A lawyer cannot act against their own client, so we compare your names with our records first." },
  { icon: <BookOpenText />, title: "A lawyer reads your note", text: "They see whether this is something we do, and which dates matter." },
  { icon: <MessageSquare />, title: "We call or write to you", text: "You hear from us either way. If we cannot help, we say so." },
];

/** What happens to a note after it is sent. */
export function Steps() {
  return <ol className="site-steps">{STEPS.map(({ icon, title, text }) => <li key={title}><i>{icon}</i><h3>{title}</h3><p>{text}</p></li>)}</ol>;
}
