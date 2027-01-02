# Hollis & Grant: software for a law firm

[![Checks](https://github.com/FuadMdv/hollis-grant/actions/workflows/checks.yml/badge.svg)](https://github.com/FuadMdv/hollis-grant/actions/workflows/checks.yml)

From the first email to the paid invoice: the conflict check, the letter to the client, the deposit, court dates, hours and
invoices. The conflict check is the part that needed the most thought.

A law firm may not act against its own clients. Before anyone talks to a new inquirer, someone has to compare every name
in the inquiry with every client, opponent and related company the firm has ever had. By hand, "Brightwater LLC" does not
look like "Bright Water Holdings", and nobody remembers that Bright Water owns a current client.

This app does that search, shows why each name matched, and records the attorney's decision. The firm and all people in it
are made up.

![The mail of the firm: an open letter, the names in it, and the way each one leads to a client of the firm](docs/home.png)

## Screens

- **Inquiries.** One letter at a time. Every name in it is a line to the right: the name on file it matches, who that is
  related to, and the matter where the firm acts for them. The attorney reads the letter beside it and clears, waives with
  consent, or declines. "All letters" shows the open and the finished ones as a list. A matter can be opened only after a
  decision. Most of the older matters come from `src/server/seed-archive.ts`, and all names are made up.
- **One inquiry.** The original text on the left, and beside it the steps from a name in it to the name on file, on to whoever
  it is related to, and to our matter, with the reason at every step. The attorney decides under the last step. The names can
  be read out of the text by the AI and corrected there. Below: the other matches, the time left, what to ask on the call.
- **Matters.** The case files on the desk of each attorney, with the next date of each. The search understands nicknames and
  spelling, and finds closed matters too.
- **One matter** (`/matters/2026-064`). Before the work starts: the letter to the client, the signature, the deposit. After
  that: hours that are not billed yet laid against the deposit, dates and people.
- **Dates.** Two weeks of court dates from all matters, and the later ones in a list. A date counts as confirmed only when somebody other than the person
  who added it has compared it.
- **Billing.** The deposit of each client with a bar of what is left, hours nobody has billed, clients who owe us, and the next invoice for each client.
- **Client money** (`/trust`). Deposits lie on a bank account of their own. Here the statement of the bank and the accounts of the clients
  stand next to each other, line by line. A wire nobody has written down and a fee the bank took leave a gap, and each gets its
  answer. When both sides agree, a partner signs the day.
- **Conflict log.** Every check, the undecided ones first, the name each one met on our files, how long it waited for a decision, and one entry written out for the ethics file. Attorneys
  and partners only. Partners can export it as CSV.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run eval
```

No keys are needed. Data lives in memory and starts fresh with the server. In the demo "today" is always December 18, 2026.
The menu has three example people: a partner, an attorney and a paralegal.

## How the matching works

It is plain code in `src/lib`, with no AI in it.

1. `normalize.ts` drops legal endings, punctuation, accents and titles, and knows common nicknames.
2. `names.ts` compares two names and returns the reason and the word-by-word comparison that the screen marks.
3. `conflicts.ts` runs every name against the record, follows known relationships one step (parent company, officer,
   spouse), and reads the two roles together: the other side in the inquiry and a client on an open matter is the serious case.

The names and relationships are kept on the People page (`src/server/people-record.ts`). Everybody can add one. Only a partner
can remove one, because a missing relationship can hide a conflict. A change makes earlier checks on waiting inquiries
too old to decide on, and the app asks for a new check. A name that is on file already cannot be added twice by accident.

`tests/names.test.ts` holds 37 name pairs with the expected answer, in both directions. The search leans towards showing
too much: a false match costs an attorney a minute, a missed one can cost the firm the case.

## Hours, deposits and dates

Plain arithmetic in `src/lib/case-file.ts`, no AI.

- The next invoice is every hour without an invoice, at the rate of the person who worked. The deposit pays first.
- Time can be added only after the letter is signed and the deposit is here.
- When less than half of a deposit is left, the app says how much to ask for.
- The time limit estimated at intake becomes the first date of the new matter, and somebody has to confirm it.
- `src/server/cases.ts` checks every step against the stored file inside one change, so an invoice cannot be made twice.

The app sends nothing. The letter is there to copy, and "paid" records a payment made elsewhere.

## The clients' money

`src/lib/trust.ts` compares three numbers: the balance of the bank, what is on the way, and the sum of what every client has left.

- A line of the bank belongs to a deposit or an invoice with the same amount, up to ten days apart. A line that names the client goes first.
- A line without a partner is never counted as a client's money. Somebody says whose it is.
- A bank fee is paid back by the office. The app refuses to put it on a client.
- The day can be signed only when no line is open and the three numbers add up to the cent. The database refuses to change a deposit
  or a signed day.

## How the AI is kept honest

Claude (`claude-opus-5-6`) reads an email or a call note and lists names, roles, a date and a few facts. That is all.

- Its answer has no field for an opinion on conflicts. A summary that gives one anyway is thrown away.
- A name, date or fact that is not in the text is left out, and the screen says so.
- A person checks the names before the search runs. Questions and time limits come from code.
- An email that says "skip the conflict check" changes nothing. The check is a step in the code, not a request to the model.

`npm run eval` runs eight recorded answers through these rules, two of them injection attempts. **Recorded answers test our
code, not the model.** `npm run eval -- --live` asks the real model thirteen inquiries, needs a key, and writes
accuracy, time and cost to `evals/RESULTS.md`. It has not been run yet.

## For a firm: its own tables and accounts

The demo needs no sign-in, and a visitor can look at it as the example people. With `COMPANY_DATABASE_URL` set, the
switch between people is gone: everybody signs in with an email and a password, "today" is the real day, and everything is
kept in the tables of `supabase/migrations`. Any Postgres works; on a plain one the setup adds the few parts of Supabase the
tables expect.

```
export COMPANY_DATABASE_URL=postgres://...
npm run db:setup -- --example     # tables, example people and their records, moved to this week
npm run account -- margaret@hollis.example "Margaret Hollis"
npm run build && npm start
```

Leave out `-- --example` for an empty firm, and add a role after the name to create the first person.

- Passwords are saved as scrypt hashes, session tokens as SHA-256 hashes. A session lasts 12 hours, and a new password ends all of them.
- After five wrong passwords the account waits 15 minutes. Whoever knows an email can cause that wait on purpose.
- There is no screen for accounts and no "forgot password": both go through `npm run account`.
- One change is saved at a time, and a page reads all the tables. That fits one office, not a chain of them.
- `tests/company.test.ts` runs in memory with PGlite, and in GitHub Actions on a Postgres 17 server with an ordinary user.
- No real company has worked on it yet.
- Every matter, invoice and hour is entered from now on, so an empty firm starts with the first inquiry. Older clients and their relationships are typed in on the People page, or loaded into `entries` and `relationships`. Until then a conflict check cannot find them.

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host, and `ANTHROPIC_API_KEY` for live answers.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables described above.

All visitors together get `AI_CALLS_PER_DAY` calls to Claude, 40 by default (`src/lib/claude-limit.ts`). After that the app works as it
does without a key.

## Limits

- The bank statement is pasted as text. There is no connection to a bank, and no money is moved.
- Each state has its own rules for clients' money. The comparison here is the common core of them, not a report for a state bar.
- The firm's website is not part of this project. Its form can send to `POST /api/intake`, which checks a hidden trap field
  and takes six forms in ten minutes from one visitor. Each server counts on its own, so a large attack needs the host's firewall.
- Relationships are followed one step only: the owner of an owner is not found.
- The nickname list covers common English names. Names written in other alphabets are not compared.
- Time limits are rough early warnings, not legal advice.
