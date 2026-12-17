-- Raw record: every ingested item exactly as it arrived. Append-only.
-- (channel, external_id) makes re-pulling the same item a no-op.
create table raw_events (
  id          bigint generated always as identity primary key,
  channel     text        not null,
  external_id text        not null,
  occurred_at timestamptz,
  received_at timestamptz not null default now(),
  payload     jsonb       not null,
  unique (channel, external_id)
);

-- Derived records. Everything below can be rebuilt from raw_events.
create table people (
  id           bigint generated always as identity primary key,
  display_name text        not null,
  created_at   timestamptz not null default now()
);

create table identities (
  id        bigint generated always as identity primary key,
  person_id bigint not null references people (id),
  channel   text   not null,
  handle    text   not null,
  unique (channel, handle)
);

create table interactions (
  id           bigint generated always as identity primary key,
  raw_event_id bigint      not null references raw_events (id),
  person_id    bigint      references people (id),
  occurred_at  timestamptz not null,
  summary      text        not null
);

-- Proposed actions, the owner's decision on each, and what was run.
create table proposals (
  id           bigint generated always as identity primary key,
  action_type  text        not null,
  payload      jsonb       not null,
  payload_hash text        not null,
  created_at   timestamptz not null default now()
);

create table decisions (
  id            bigint generated always as identity primary key,
  proposal_id   bigint      not null unique references proposals (id),
  verdict       text        not null check (verdict in ('approved', 'edited', 'rejected')),
  final_payload jsonb,
  decided_at    timestamptz not null default now(),
  check ((verdict = 'rejected') = (final_payload is null))
);

create table executions (
  id          bigint generated always as identity primary key,
  proposal_id bigint      not null unique references proposals (id),
  executed_at timestamptz not null default now()
);

-- Append-only tables reject changes from every role, including the owner.
create function reject_change() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name;
end;
$$;

create trigger raw_events_append_only before update or delete or truncate on raw_events
  for each statement execute function reject_change();
create trigger proposals_append_only before update or delete or truncate on proposals
  for each statement execute function reject_change();
create trigger decisions_append_only before update or delete or truncate on decisions
  for each statement execute function reject_change();
create trigger executions_append_only before update or delete or truncate on executions
  for each statement execute function reject_change();

-- The application connects as a member of this role, never as the table owner.
create role nexus_app nologin;
grant select, insert on raw_events, proposals, decisions, executions to nexus_app;
grant select, insert, update, delete on people, identities, interactions to nexus_app;
