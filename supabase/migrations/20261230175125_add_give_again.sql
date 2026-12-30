-- Give a finished test again (roadmap 10.12, ADR-063, narrows ADR-008 and ADR-040). Once a visit is closed, an
-- administrator can give one of its finished tests (completed, stopped or not given) again on the same link, with
-- a note saying why. The old result isn't deleted: it's copied into replaced_results, read-only, until the legal
-- review (roadmap 12.1) says whether it may be. The test's row is reset to a fresh pending row, the visit opens
-- again, and the note is saved on the test. Only the new result shows on the client page, in the CSV and sheets.
-- The old sheet files stay in Storage, since each save writes to a new folder.

-- 1. Each test's run: 0 at first, one more each time it's given again. check-link gives it to the client's tab and
--    save-result refuses a result from an earlier run, so a save retried from a screen open before Give again
--    can't become the new result.
alter table public.sequence_tests
  add column run integer not null default 0,
  add constraint sequence_tests_run_check check (run >= 0);

-- 2. The replaced results: a copy of each result as it stood, with who replaced it, when and why.
create table public.replaced_results (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null,
  sequence_test_id uuid not null,
  status text not null,
  test_version text,
  started_at timestamptz,
  completed_at timestamptz,
  scores jsonb,
  browser_scores jsonb,
  raw_data jsonb,
  sheets jsonb,
  screen_width integer,
  screen_height integer,
  stop_reason text,
  stop_requested_at timestamptz,
  stopped_by uuid,
  restart_count integer not null,
  replaced_at timestamptz not null default now(),
  replaced_by uuid not null,
  note text not null,
  constraint replaced_results_test_fkey foreign key (sequence_test_id, practice_id)
    references public.sequence_tests (id, practice_id) on delete restrict,
  constraint replaced_results_replaced_by_fkey foreign key (replaced_by, practice_id)
    references public.clinicians (id, practice_id),
  constraint replaced_results_status_check check (status in ('completed', 'stopped', 'not_given')),
  constraint replaced_results_note_check check (note ~ '\S')
);

create index replaced_results_practice_id_idx on public.replaced_results (practice_id);
create index replaced_results_sequence_test_id_idx on public.replaced_results (sequence_test_id);
create index replaced_results_replaced_by_idx on public.replaced_results (replaced_by);

-- Administrators may read their own practice's replaced results, and nothing else: rows are only ever added by
-- give_test_again below, and never changed or deleted (ADR-027).
alter table public.replaced_results enable row level security;

grant select, insert, update, delete on public.replaced_results to service_role;
grant select on public.replaced_results to authenticated;

create policy replaced_results_select on public.replaced_results
  for select to authenticated
  using (practice_id = (select private.current_practice_id()));

-- 3. The lock on finished rows, as in add_pause_and_restart, except during give_test_again: then a finished row
--    may be put back to pending. That function sets app.giving_again for its own transaction only; nothing else
--    can set it (pg_catalog's set_config isn't reachable through the API).
create or replace function public.protect_finished_sequence_test()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_setting('app.giving_again', true) = 'on' and old.status <> 'pending' and new.status = 'pending' then
    return new;
  end if;

  if old.status <> 'pending' then
    raise exception 'A finished test can''t be changed';
  end if;

  if old.stop_requested_at is not null
    and (new.stop_requested_at is distinct from old.stop_requested_at
      or new.stop_reason is distinct from old.stop_reason
      or new.stopped_by is distinct from old.stopped_by) then
    raise exception 'A stop can''t be changed once requested';
  end if;

  if (new.holds_reached < old.holds_reached or new.holds_released < old.holds_released)
    and not (new.holds_reached = 0 and new.holds_released = 0 and old.stop_requested_at is null)
    and not (old.stop_requested_at is null
      and old.holds_reached = old.holds_released
      and new.holds_reached = old.holds_reached - 1
      and new.holds_released = old.holds_released - 1) then
    raise exception 'A hold can''t be undone, except by a reset to 0 or a pause, before any stop';
  end if;

  if old.skip_requested is not null
    and new.skip_requested is distinct from old.skip_requested
    and not (new.skip_requested is null and new.holds_reached = 0 and new.holds_released = 0) then
    raise exception 'A skip can''t be changed once requested, except by a reset';
  end if;

  return new;
end;
$$;

-- 4. The lock on closed visits, as in protect_finished_rows, except that give_test_again may open one again.
create or replace function public.protect_closed_sequence()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'open'
    and not (current_setting('app.giving_again', true) = 'on' and new.status = 'open') then
    raise exception 'A closed sequence can''t be changed';
  end if;

  return new;
end;
$$;

-- 5. Give again. The visit must be closed with none of its tests pending, so no client's screen is running any of
--    them: a test given again beside another pending one could have that test's progress reported against it.
--    (A discontinued visit can still have a begun test waiting for its screen, ADR-061.) One test at a time.
create function public.give_test_again(sequence_test_id uuid, note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_practice_id uuid := private.current_practice_id();
  test public.sequence_tests;
begin
  if caller_practice_id is null then
    raise exception 'Only an administrator can give a test again' using errcode = '42501';
  end if;

  if note is null or note !~ '\S' then
    raise exception 'Say why the test is given again' using errcode = '22023';
  end if;

  -- The test, locked, in the caller's practice and finished.
  select * into test
  from public.sequence_tests as candidate
  where candidate.id = give_test_again.sequence_test_id
    and candidate.practice_id = caller_practice_id
    and candidate.status in ('completed', 'stopped', 'not_given')
  for update;

  if not found then
    raise exception 'This test can''t be given again' using errcode = 'P0002';
  end if;

  -- Its visit, locked, and closed.
  perform 1
  from public.sequences as visit
  where visit.id = test.sequence_id
    and visit.status in ('completed', 'discontinued')
  for update;

  if not found then
    raise exception 'This visit is still open' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.sequence_tests as other
    where other.sequence_id = test.sequence_id and other.status = 'pending'
  ) then
    raise exception 'A test in this visit is still ending' using errcode = 'P0002';
  end if;

  insert into public.replaced_results (
    practice_id, sequence_test_id, status, test_version, started_at, completed_at, scores, browser_scores,
    raw_data, sheets, screen_width, screen_height, stop_reason, stop_requested_at, stopped_by, restart_count,
    replaced_by, note
  ) values (
    test.practice_id, test.id, test.status, test.test_version, test.started_at, test.completed_at, test.scores,
    test.browser_scores, test.raw_data, test.sheets, test.screen_width, test.screen_height, test.stop_reason,
    test.stop_requested_at, test.stopped_by, test.restart_count, (select auth.uid()), note
  );

  -- For this transaction only, the locks above allow the reset and the reopening.
  perform pg_catalog.set_config('app.giving_again', 'on', true);

  update public.sequence_tests as row_to_reset
  set status = 'pending',
      test_version = null,
      started_at = null,
      completed_at = null,
      scores = null,
      browser_scores = null,
      raw_data = null,
      sheets = null,
      screen_width = null,
      screen_height = null,
      stop_reason = null,
      stop_requested_at = null,
      stopped_by = null,
      holds_reached = 0,
      holds_released = 0,
      began_at = null,
      timed_part = null,
      timed_part_started_at = null,
      skip_requested = null,
      live_scores = null,
      paused_at = null,
      restart_count = 0,
      run = row_to_reset.run + 1
  where row_to_reset.id = test.id;

  update public.sequences as visit
  set status = 'open'
  where visit.id = test.sequence_id;

  perform pg_catalog.set_config('app.giving_again', 'off', true);

  insert into public.sequence_test_notes (practice_id, sequence_test_id, body, created_by)
  values (test.practice_id, test.id, 'Given again: ' || note, (select auth.uid()));
end;
$$;

revoke execute on function public.give_test_again(uuid, text) from public, anon;
grant execute on function public.give_test_again(uuid, text) to authenticated;
