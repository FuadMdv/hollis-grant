"use client";

import { ArrowUpRight, FilePlus2, HelpCircle, Landmark, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { formatDate, formatDay, shortDay, today } from "@/lib/clock";
import { exact } from "@/lib/trust";
import type { TrustStepInput } from "@/server/requests";
import type { TrustView } from "@/server/trust";
import { Entry, Folders, Mail, OpenHead } from "../Mail";
import { send, useAction } from "../useAction";
import { AddLines } from "./AddLines";
import { BothSides } from "./BothSides";

type Folder = "bank" | "clients";
type OpenLine = TrustView["open"][number];

/** Is the money of every client really at the bank? Both sides lie next to each other, line by line. */
export function TrustDesk({ view }: { view: TrustView }) {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  const [folder, setFolder] = useState<Folder>("bank");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [isAdding, setAdding] = useState(false);
  const { open, accounts, checks } = view;
  const take = (step: TrustStepInput, after?: () => void) =>
    run(async () => {
      await send("POST", "/api/trust", step);
      router.refresh();
      after?.();
    });
  const picked = accounts.find(({ id }) => id === chosenId);
  const account = picked ?? accounts[0];
  const question = open.find(({ id }) => id === chosenId) ?? open[0];

  return (
    <Mail
      onPhone={folder === "bank" ? "both" : picked ? "letter" : "list"}
      bar={
        <>
          <button className="btn" onClick={() => setAdding(true)}><FilePlus2 /> Add bank lines</button>
          <Folders openId={folder} onOpen={(id) => { setFolder(id); setChosenId(null); }} folders={[{ id: "bank", label: "Bank", count: open.length }, { id: "clients", label: "Clients", count: accounts.length }]} />
          <p>{formatDay(today())}</p>
        </>
      }
      title={folder === "clients" ? `We hold ${exact(view.clients)} for clients` : open.length ? `${open.length === 1 ? "One line of the bank needs" : `${open.length} lines of the bank need`} an answer` : "Every line of the bank has its answer"}
      open={folder === "bank"
        ? <BankSide view={view} question={question} isBusy={isBusy} problem={problem} take={take} />
        : account && <Account key={account.id} account={account} onBack={() => setChosenId(null)} />}
    >
      {folder === "bank" ? (
        <ul>
          {open.map((line) => (
            <Row key={line.id} icon={<HelpCircle />} name={line.text} side={shortDay(line.on)} line={line.amount > 0 ? `${exact(line.amount)} came in` : `The bank took ${exact(-line.amount)}`} state={line.amount > 0 ? "Nobody’s yet" : "Not the clients’ to pay"} isBad isOpen={line === question} onOpen={() => setChosenId(line.id)} />
          ))}
          {checks.map((check) => <Row key={check.on} icon={<ShieldCheck />} name={`Signed ${shortDay(check.on)}`} line={`${exact(check.clients)} for clients`} state={check.by} isOpen={false} />)}
        </ul>
      ) : (
        <ul>
          {accounts.map((item) => (
            <Entry key={item.id} name={item.client} side={exact(item.held)} line={item.number} state={item.lines.length ? `${item.lines.at(-1)!.what}, ${shortDay(item.lines.at(-1)!.on)}` : "No deposit yet"} isOpen={item === account} onOpen={() => setChosenId(item.id)} />
          ))}
        </ul>
      )}
      {isAdding && <AddLines isBusy={isBusy} problem={problem} onClose={() => setAdding(false)} onAdd={(lines) => take({ do: "add lines", lines }, () => setAdding(false))} />}
    </Mail>
  );
}

type RowProps = { icon: ReactNode; name: string; side?: string; line: string; state: string; isBad?: boolean; isOpen: boolean; onOpen?: () => void };

/** A line of the list with an icon where a person would have initials. */
function Row({ icon, name, side, line, state, isBad, isOpen, onOpen }: RowProps) {
  const content = <><span className="initials" aria-hidden="true">{icon}</span><p><b>{name}</b>{side && <time>{side}</time>}</p><span>{line}</span><em data-conflict={isBad || undefined}>{state}</em></>;
  return <li>{onOpen ? <button aria-current={isOpen || undefined} onClick={onOpen}>{content}</button> : <div className="trust-signed">{content}</div>}</li>;
}

type BankSideProps = { view: TrustView; question?: OpenLine; isBusy: boolean; problem: string | null; take: (step: TrustStepInput) => void };

function BankSide({ view, question, isBusy, problem, take }: BankSideProps) {
  const { bank, clients, onTheWay, open, unexplained, maySign, checks, accounts, lastLineOn } = view;
  const total = (items: { amount: number }[]) => items.reduce((sum, { amount }) => sum + amount, 0);
  const isSigned = checks[0]?.on === today();
  const nothing = unexplained
    ? { title: `${exact(Math.abs(unexplained))} without an explanation`, note: "The first balance of the bank and our first deposits do not agree.", icon: <HelpCircle /> }
    : { title: isSigned ? "Checked and signed today" : "Both sides agree", note: isSigned ? `Signed by ${checks[0].by}.` : maySign ? "Your signature keeps today’s numbers." : "A partner can sign it now.", icon: <ShieldCheck /> };
  return (
    <>
      <OpenHead title="Client money" note={lastLineOn ? `Bank lines until ${formatDate(lastLineOn)}` : "No bank lines yet"} back={() => {}} />
      <dl className="trust-sum">
        <div><dt>At the bank</dt><dd>{exact(bank)}</dd></div>
        {open.length > 0 && <div data-open><dt>No answer yet</dt><dd>{exact(-total(open))}</dd></div>}
        {onTheWay.length > 0 && <div><dt>On the way</dt><dd>{exact(total(onTheWay))}</dd></div>}
        <div><dt>Our clients’ money</dt><dd>{exact(clients)}</dd></div>
      </dl>
      <BothSides view={view} questionId={question?.id} />
      {question
        ? <Answer key={question.id} line={question} accounts={accounts} isBusy={isBusy} problem={problem} take={take} />
        : (
          <section className="answer" aria-label="Check">
            <header data-tone={unexplained ? "conflict" : "clear"}><h2>{nothing.icon} {nothing.title}</h2><p>{nothing.note}</p>{problem && <p className="bad" role="status">{problem}</p>}</header>
            {!unexplained && !isSigned && maySign && <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "sign" })}>Sign the check</button>}
          </section>
        )}
    </>
  );
}

/** What to do with a line that is on nobody's account. */
function Answer({ line, accounts, isBusy, problem, take }: { line: OpenLine; accounts: TrustView["accounts"] } & Pick<BankSideProps, "isBusy" | "problem" | "take">) {
  const [matterId, setMatterId] = useState(line.owner?.id ?? "");
  const isIn = line.amount > 0;
  return (
    <section className="answer" aria-label="Answer">
      <header data-tone="conflict">
        <h2><Landmark /> {isIn ? `Whose ${exact(line.amount)} is this?` : `Who pays the ${exact(-line.amount)}?`}</h2>
        <p>{!isIn ? "Clients do not pay our bank fees, so the office puts the money back." : line.owner ? `It looks like the deposit of ${line.owner.client}.` : "Ask the bank who sent it, then choose the client."}</p>
        {problem && <p className="bad" role="status">{problem}</p>}
      </header>
      {isIn ? (
        <div className="trust-owner">
          <select aria-label="Client" value={matterId} onChange={(e) => setMatterId(e.target.value)}>
            <option value="">Choose a client</option>
            {accounts.toSorted((a, b) => a.client.localeCompare(b.client)).map(({ id, client, number }) => <option key={id} value={id}>{client}, {number}</option>)}
          </select>
          <button className="btn btn-primary" disabled={isBusy || !matterId} onClick={() => take({ do: "put on account", lineId: line.id, matterId })}>Put it there</button>
        </div>
      ) : <button className="btn btn-primary" disabled={isBusy} onClick={() => take({ do: "office pays", lineId: line.id })}>The office pays it</button>}
    </section>
  );
}

/** Every movement of one client's money, and what was left after it. */
function Account({ account: { client, number, held, lines }, onBack }: { account: TrustView["accounts"][number]; onBack: () => void }) {
  return (
    <>
      <OpenHead title={client} note={number} back={onBack}><Link className="btn" href={`/matters/${number}`}>Open the matter <ArrowUpRight /></Link></OpenHead>
      <div className="account">
        <p className="big"><b>{exact(held)}</b> <small>held for this client</small></p>
        {lines.length > 0 && (
          <table className="bill trust-ledger">
            <thead><tr><th>Date</th><th>What</th><th>In or out</th><th>Left</th></tr></thead>
            <tbody>{lines.map(({ id, on, what, amount, left }) => <tr key={id}><td>{formatDate(on)}</td><td><b>{what}</b></td><td data-in={amount > 0 || undefined}>{amount > 0 && "+"}{exact(amount)}</td><td>{exact(left)}</td></tr>)}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
