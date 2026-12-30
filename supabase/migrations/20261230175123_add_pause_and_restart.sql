-- Pause and Restart a real part (roadmap 10.11, ADR-062). During a timed part (Trail Making's Part A or Part B,
-- SWAPS's Test), an administrator's Pause puts the test back at the hold before that part: both hold counts drop
-- by one, to the same value. The client's tab sees the lower count, throws away that part's attempt and waits at
-- the hold, then reports it again, so Continue (shown as "Restart Part A") gives the part again from its
-- instructions. Finished samples are kept. Nothing about the abandoned attempt is saved except the count.

-- 1. When the test was last paused (null once Continue restarts it), and how many times a part was restarted.
alter table public.sequence_tests
  add column paused_at timestamptz,
  add column restart_count integer not null default 0,
  add constraint sequence_tests_restart_count_check check (restart_count >= 0);

-- 2. The lock on finished rows, as in add_skip_requests, with one more allowed drop of the hold counts: from a
--    part that's running (both counts equal) to the hold just before it, by exactly one each, with no stop.
create or replace function public.protect_finished_sequence_test()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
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

-- 3. Pause: only while the part that starts at this hold is running, so its hold is released and the next one
--    not yet reached. Not below hold 2: the first hold comes before the test starts, and a sample has no pause.
--    The visit must be open. Not a part that was skipped (Skip Part A leaves the counts looking like Part A is
--    running until the tab moves on), and not a part the tab has already finished (its scores are in
--    live_scores, under the same key as the timed part, ADR-058). The timed part's clock is cleared at once, so
--    the dashboard's counter stops.
create function public.pause_test(sequence_test_id uuid, part text, part_hold integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_practice_id uuid := private.current_practice_id();
begin
  if caller_practice_id is null then
    raise exception 'Only an administrator can pause a test' using errcode = '42501';
  end if;

  if part is null or part !~ '^[A-Za-z]{1,40}$' or part_hold is null or part_hold < 2 then
    raise exception 'Not a part a test could pause' using errcode = '22023';
  end if;

  update public.sequence_tests as test
  set holds_reached = part_hold - 1,
      holds_released = part_hold - 1,
      timed_part = null,
      timed_part_started_at = null,
      paused_at = now(),
      restart_count = test.restart_count + 1
  where test.id = sequence_test_id
    and test.practice_id = caller_practice_id
    and test.status = 'pending'
    and test.stop_requested_at is null
    and test.holds_released = part_hold
    and test.holds_reached = part_hold
    and test.skip_requested is distinct from part
    and not coalesce(test.live_scores ? part, false)
    and exists (
      select 1 from public.sequences as visit
      where visit.id = test.sequence_id and visit.status = 'open'
    );

  if not found then
    raise exception 'This part has already finished, or isn''t running' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.pause_test(uuid, text, integer) from public, anon;
grant execute on function public.pause_test(uuid, text, integer) to authenticated;

-- 4. Continue, as in add_clinician_stop_and_continue, also ending a pause: after a pause, it's the Restart.
create or replace function public.continue_test(sequence_test_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_practice_id uuid := private.current_practice_id();
begin
  if caller_practice_id is null then
    raise exception 'Only an administrator can continue a test' using errcode = '42501';
  end if;

  update public.sequence_tests as test
  set holds_released = test.holds_reached,
      paused_at = null
  where test.id = sequence_test_id
    and test.practice_id = caller_practice_id
    and test.status = 'pending'
    and test.stop_requested_at is null
    and test.holds_reached > test.holds_released;
end;
$$;
