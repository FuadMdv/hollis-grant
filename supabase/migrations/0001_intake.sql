-- Client intake and conflict checks.
-- Rules that protect the firm live here as well as in the app: who may decide, and that the log cannot be rewritten.

create type area as enum ('employment', 'business', 'real_estate');
create type party_kind as enum ('person', 'company');
create type staff_role as enum ('paralegal', 'attorney', 'partner');
create type outcome as enum ('clear', 'waive', 'decline');

create table staff (
  id uuid primary key,                       -- the user id from Supabase Auth
  name text not null check (length(name) between 2 and 120),
  role staff_role not null
);

create table entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  kind party_kind not null,
  aliases text[] not null default '{}'
);

create table relationships (
  from_id uuid not null references entries on delete restrict,
  to_id uuid not null references entries on delete restrict,
  type text not null check (type in ('parent', 'officer', 'spouse')),
  primary key (from_id, to_id, type),
  check (from_id <> to_id)
);
create index on relationships (to_id);

create table matters (
  id uuid primary key default gen_random_uuid(),
  number text not null unique check (number ~ '^\d{4}-\d{3}$'),
  title text not null,
  area area not null,
  attorney_id uuid not null references staff on delete restrict,
  opened_on date not null,
  closed_on date check (closed_on >= opened_on)
);

create table matter_parties (
  matter_id uuid not null references matters on delete restrict,
  entry_id uuid not null references entries on delete restrict,
  role text not null check (role in ('client', 'adverse', 'related', 'witness')),
  primary key (matter_id, entry_id)
);
create index on matter_parties (entry_id);

create table inquiries (
  id uuid primary key default gen_random_uuid(),
  reference bigint generated always as identity (start with 1095) unique,
  received_at timestamptz not null default now(),
  source text not null check (source in ('website', 'email', 'phone')),
  contact_name text not null check (length(contact_name) between 2 and 120),
  contact_email text check (length(contact_email) <= 200),
  body text not null check (length(body) between 20 and 8000),
  area area,
  event_date date,
  parties jsonb not null default '[]' check (jsonb_typeof(parties) = 'array'),
  facts jsonb not null default '[]' check (jsonb_typeof(facts) = 'array'),
  summary text,
  attorney_id uuid references staff on delete restrict,
  matter_id uuid unique references matters on delete restrict
);

-- The tally from before the app. Nobody changes it, so there is only a read policy.
create table earlier_months (
  month date primary key check (extract(day from month) = 1),
  inquiries integer not null check (inquiries >= 0),
  conflicts integer not null check (conflicts between 0 and inquiries)
);

create table conflict_checks (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references inquiries on delete restrict,
  ran_at timestamptz not null default now(),
  ran_by uuid not null references staff on delete restrict,
  parties jsonb not null,                    -- the names as they were when the check ran
  names_searched integer not null check (names_searched >= 0),
  matters_searched integer not null check (matters_searched >= 0),
  hits jsonb not null
);
create index on conflict_checks (inquiry_id, ran_at desc);

create table decisions (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null unique references conflict_checks on delete restrict,
  outcome outcome not null,
  decided_at timestamptz not null default now(),
  decided_by uuid not null references staff on delete restrict,
  reason text not null check (length(trim(reason)) >= 10),
  consent_from text,
  check ((outcome = 'waive') = (consent_from is not null))
);

-- The log is append-only for everyone, the table owner included.
create function refuse_log_change() returns trigger language plpgsql as $$
begin
  raise exception 'The conflict log cannot be changed';
end $$;

create trigger keep_checks before update or delete or truncate on conflict_checks
  for each statement execute function refuse_log_change();
create trigger keep_decisions before update or delete or truncate on decisions
  for each statement execute function refuse_log_change();

-- A matter may only be attached to an inquiry whose latest check was cleared or waived.
create function require_decision() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.matter_id is not null and new.matter_id is distinct from old.matter_id and not exists (
    select 1
    from (select id from conflict_checks where inquiry_id = new.id order by ran_at desc limit 1) latest
    join decisions on decisions.check_id = latest.id and decisions.outcome in ('clear', 'waive')
  ) then
    raise exception 'A matter needs a cleared or waived conflict check';
  end if;
  return new;
end $$;
create trigger matter_needs_decision before update on inquiries
  for each row execute function require_decision();

create function my_role() returns staff_role language sql stable security definer set search_path = public as $$
  select role from staff where id = auth.uid()
$$;

create function may_decide(for_check uuid) returns boolean language sql stable security definer set search_path = public as $$
  select my_role() = 'partner' or (my_role() = 'attorney' and exists (
    select 1 from conflict_checks c join inquiries e on e.id = c.inquiry_id
    where c.id = for_check and e.attorney_id = auth.uid()
  ))
$$;

alter table staff enable row level security;
alter table entries enable row level security;
alter table relationships enable row level security;
alter table matters enable row level security;
alter table matter_parties enable row level security;
alter table inquiries enable row level security;
alter table earlier_months enable row level security;
alter table conflict_checks enable row level security;
alter table decisions enable row level security;

create policy staff_read on staff for select to authenticated using (my_role() is not null);

create policy record_read on entries for select to authenticated using (my_role() is not null);
create policy record_add on entries for insert to authenticated with check (my_role() in ('attorney', 'partner'));
create policy links_read on relationships for select to authenticated using (my_role() is not null);
create policy links_add on relationships for insert to authenticated with check (my_role() in ('attorney', 'partner'));
create policy matters_read on matters for select to authenticated using (my_role() is not null);
create policy matters_add on matters for insert to authenticated with check (my_role() in ('attorney', 'partner'));
create policy parties_read on matter_parties for select to authenticated using (my_role() is not null);
create policy parties_add on matter_parties for insert to authenticated with check (my_role() in ('attorney', 'partner'));

create policy earlier_months_read on earlier_months for select to authenticated using (my_role() is not null);
create policy inquiries_read on inquiries for select to authenticated using (my_role() is not null);
create policy inquiries_add on inquiries for insert to authenticated with check (my_role() is not null and matter_id is null);
create policy inquiries_edit on inquiries for update to authenticated using (my_role() is not null and matter_id is null) with check (my_role() is not null);

-- A visitor can send the website form and read nothing back.
create policy inquiries_public on inquiries for insert to anon
  with check (source = 'website' and matter_id is null and attorney_id is null and summary is null);

create policy checks_read on conflict_checks for select to authenticated using (my_role() is not null);
create policy checks_add on conflict_checks for insert to authenticated with check (my_role() is not null and ran_by = auth.uid());

-- The reason behind a decision is for lawyers. Paralegals read the outcome from the view below.
create policy decisions_read on decisions for select to authenticated using (my_role() in ('attorney', 'partner'));
create policy decisions_add on decisions for insert to authenticated with check (decided_by = auth.uid() and may_decide(check_id));

create view decision_outcomes as
  select id, check_id, outcome, decided_at, decided_by from decisions where my_role() is not null;

revoke all on all tables in schema public from anon, authenticated;
grant select, insert on staff, entries, relationships, matters, matter_parties, conflict_checks, decisions to authenticated;
grant select on earlier_months to authenticated;
grant select, insert, update on inquiries to authenticated;
grant select on decision_outcomes to authenticated;
grant insert on inquiries to anon;
