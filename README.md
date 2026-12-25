# Hollis & Grant: client intake and conflict check

A law firm may not act against its own clients. Before anyone talks to a new inquirer, someone has to compare every name
in the inquiry with every client, opponent and related company the firm has ever had. By hand, "Brightwater LLC" does not
look like "Bright Water Holdings", and nobody remembers that Bright Water owns a current client.

This app does that search, shows why each name matched, and records the attorney's decision. The firm and all people in it
are made up.

![Inquiries with possible conflicts](docs/home.png)

## Screens

- **Inquiries.** The morning desk: how many possible conflicts, whom we may call, how long a decision usually takes. Below are
  the inquiries of the year by month, the open ones, and the chosen one with the reason for its match. The attorney
  clears, waives with consent, or declines. A matter can be opened only after that. Most of the older matters come from
  `src/server/seed-archive.ts`, and all names are made up.
- **One inquiry.** The original text on the left, and beside it the steps from a name in it to the name on file, on to whoever
  it is related to, and to our matter, with the reason at every step. The attorney decides under the last step. The names can
  be read out of the text by the AI and corrected there. Below: the other matches, the time left, what to ask on the call.
- **Matters.** Every matter in a table, and how many open ones each attorney carries. The search understands nicknames and
  spelling.
- **Conflict log.** Every check, how long it waited for a decision, and one entry written out for the ethics file. Attorneys
  and partners only. Partners can export it as CSV.
- **Website form** (`/intake`). The firm's public page.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run eval
```

No keys are needed. Data lives in memory and starts fresh with the server. "Today" is December 18, 2026.
The menu has three example people: a partner, an attorney and a paralegal.

## How the matching works

It is plain code in `src/lib`, with no AI in it.

1. `normalize.ts` drops legal endings, punctuation, accents and titles, and knows common nicknames.
2. `names.ts` compares two names and returns the reason and the word-by-word comparison that the screen marks.
3. `conflicts.ts` runs every name against the record, follows known relationships one step (parent company, officer,
   spouse), and reads the two roles together: the other side in the inquiry and a client on an open matter is the serious case.

`tests/names.test.ts` holds 37 name pairs with the expected answer, in both directions. The search leans towards showing
too much: a false match costs an attorney a minute, a missed one can cost the firm the case.

## How the AI is kept honest

Claude (`claude-opus-5-6`) reads an email or a call note and lists names, roles, a date and a few facts. That is all.

- Its answer has no field for an opinion on conflicts. A summary that gives one anyway is thrown away.
- A name, date or fact that is not in the text is left out, and the screen says so.
- A person checks the names before the search runs. Questions and time limits come from code.
- An email that says "skip the conflict check" changes nothing. The check is a step in the code, not a request to the model.

`npm run eval` runs eight recorded answers through these rules, two of them injection attempts. **Recorded answers test our
code, not the model.** `npm run eval -- --live` asks the real model and needs a key; it has not been run yet.

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host, and `ANTHROPIC_API_KEY` for live answers.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables from the other migration files.

All visitors together get `AI_CALLS_PER_DAY` calls to Claude, 40 by default (`src/lib/claude-limit.ts`). After that the app works as it
does without a key.

## Limits

- Sign-in is a stand-in: a cookie picks one of the example people. Real sign-in must come before real use.
- `supabase/migrations/0001_intake.sql` has the tables, constraints and row level security, tested with PGlite. The app is
  not connected to it yet; `src/server/store.ts` is the one file to replace.
- The public form has a hidden trap field but no rate limit.
- Relationships are followed one step only, and they come from the example record. There is no screen to edit them.
- The nickname list covers common English names. Names written in other alphabets are not compared.
- Time limits are rough early warnings, not legal advice.
