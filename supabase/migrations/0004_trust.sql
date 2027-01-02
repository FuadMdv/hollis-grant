-- The clients' money: every deposit with its day, the lines of the bank, and the checks a partner signed.

create table case_deposits (
  matter_id uuid not null references case_files on delete restrict,
  id text not null,
  received_on date not null,
  amount numeric(10, 2) not null check (amount > 0),
  carried boolean not null default false,       -- it was there before the first line of the bank
  primary key (matter_id, id)
);
insert into case_deposits (matter_id, id, received_on, amount, carried)
select matter_id, 'p1', coalesce(letter_signed_on, current_date), received, true from case_files where received > 0;
alter table case_files drop column received;

create table trust_account (
  only_one boolean primary key default true check (only_one),
  opening numeric(12, 2) not null default 0
);
insert into trust_account (opening) select coalesce(sum(d.amount), 0) - coalesce((select sum(from_deposit) from case_invoices), 0) from case_deposits d;

create table bank_lines (
  id text primary key,
  booked_on date not null,
  amount numeric(12, 2) not null check (amount <> 0),
  text text not null,
  repaid_on date,
  repaid_by uuid references staff on delete restrict,
  check ((repaid_on is null) = (repaid_by is null)),
  -- The office only puts back what the bank took.
  check (repaid_on is null or amount < 0)
);
create index on bank_lines (repaid_by);

create table trust_checks (
  checked_on date primary key,
  signed_by uuid not null references staff on delete restrict,
  bank numeric(12, 2) not null,
  clients numeric(12, 2) not null
);
create index on trust_checks (signed_by);

create function refuse_trust_change() returns trigger language plpgsql as $$
begin
  raise exception 'A deposit or a signed check cannot be changed';
end $$;
create trigger keep_deposits before update or delete or truncate on case_deposits for each statement execute function refuse_trust_change();
create trigger keep_trust_checks before update or delete or truncate on trust_checks for each statement execute function refuse_trust_change();

alter table case_deposits enable row level security;
alter table trust_account enable row level security;
alter table bank_lines enable row level security;
alter table trust_checks enable row level security;
create policy case_deposits_read on case_deposits for select to authenticated using (my_role() is not null);
create policy trust_account_read on trust_account for select to authenticated using (my_role() is not null);
create policy bank_lines_read on bank_lines for select to authenticated using (my_role() is not null);
create policy trust_checks_read on trust_checks for select to authenticated using (my_role() is not null);
revoke all on case_deposits, trust_account, bank_lines, trust_checks from anon, authenticated;
grant select on case_deposits, trust_account, bank_lines, trust_checks to authenticated;

alter table case_deposits add column seq bigint generated always as identity;
alter table trust_account add column seq bigint generated always as identity;
alter table bank_lines add column seq bigint generated always as identity;
alter table trust_checks add column seq bigint generated always as identity;
