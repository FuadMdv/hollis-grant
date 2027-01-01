-- What a firm needs to work on these tables every day: the work on a matter, and sign-in.

alter table staff add column leads_area area unique; -- answers for new inquiries in this area

create table case_files (
  matter_id uuid primary key references matters on delete restrict,
  deposit numeric(10, 2) not null check (deposit > 0),
  received numeric(10, 2) not null default 0 check (received >= 0),
  letter_sent_on date,
  letter_signed_on date check (letter_signed_on >= letter_sent_on)
);

create table case_invoices (
  matter_id uuid not null references case_files on delete restrict,
  id text not null,
  invoiced_on date not null,
  hours numeric(7, 2) not null check (hours > 0),
  amount numeric(10, 2) not null check (amount >= 0),
  from_deposit numeric(10, 2) not null check (from_deposit between 0 and amount),
  paid_on date,
  primary key (matter_id, id)
);

create table case_time (
  matter_id uuid not null references case_files on delete restrict,
  id text not null,
  worked_on date not null,
  staff_id uuid not null references staff on delete restrict,
  hours numeric(5, 2) not null check (hours > 0 and hours <= 16),
  note text not null,
  invoice_id text,
  primary key (matter_id, id),
  foreign key (matter_id, invoice_id) references case_invoices (matter_id, id)
);

create table case_deadlines (
  matter_id uuid not null references case_files on delete restrict,
  id text not null,
  title text not null,
  due_on date not null,
  added_by uuid not null references staff on delete restrict,
  -- A wrong date can lose a case, so nobody confirms their own.
  confirmed_by uuid references staff on delete restrict check (confirmed_by <> added_by),
  done_on date,
  primary key (matter_id, id)
);

alter table case_files enable row level security;
alter table case_invoices enable row level security;
alter table case_time enable row level security;
alter table case_deadlines enable row level security;
create policy case_files_read on case_files for select to authenticated using (my_role() is not null);
create policy case_invoices_read on case_invoices for select to authenticated using (my_role() is not null);
create policy case_time_read on case_time for select to authenticated using (my_role() is not null);
create policy case_deadlines_read on case_deadlines for select to authenticated using (my_role() is not null);
revoke all on case_files, case_invoices, case_time, case_deadlines from anon, authenticated;
grant select on case_files, case_invoices, case_time, case_deadlines to authenticated;

-- The order in which rows were added. The app reads them back in it.
alter table entries add column seq bigint generated always as identity;
alter table relationships add column seq bigint generated always as identity;
alter table matters add column seq bigint generated always as identity;
alter table matter_parties add column seq bigint generated always as identity;
alter table inquiries add column seq bigint generated always as identity;
alter table earlier_months add column seq bigint generated always as identity;
alter table conflict_checks add column seq bigint generated always as identity;
alter table decisions add column seq bigint generated always as identity;
alter table case_files add column seq bigint generated always as identity;
alter table case_invoices add column seq bigint generated always as identity;
alter table case_time add column seq bigint generated always as identity;
alter table case_deadlines add column seq bigint generated always as identity;

-- ---------- Sign-in ----------

create table accounts (
  person_id uuid primary key references staff on delete cascade,
  email text not null unique check (email = lower(email) and email like '%_@_%'),
  password_hash text not null,               -- scrypt, with a salt of its own
  failed_tries integer not null default 0 check (failed_tries >= 0),
  locked_until timestamptz
);

create table sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'), -- the token itself is only in the browser
  person_id uuid not null references accounts on delete cascade,
  expires_at timestamptz not null
);
create index on sessions (person_id);

-- Only the server reads these: there are no policies and no grants.
alter table accounts enable row level security;
alter table sessions enable row level security;
revoke all on accounts, sessions from anon, authenticated;
