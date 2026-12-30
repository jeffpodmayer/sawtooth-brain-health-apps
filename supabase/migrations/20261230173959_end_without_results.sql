-- End without results (ADR-061, narrows ADR-057). A stop on a test that began waits for the client's screen to
-- save what was done (ADR-049). If that screen was closed, nothing ever answers, and the test shows "Ending…
-- waiting for the client's screen" for good. This lets an administrator end such a test as not given, keeping
-- the stop's reason and administrator. What the client did is lost: it only ever existed in their browser.
-- If the visit has no other pending test and is still open, the close trigger completes it, as for a save.
-- If the client's screen comes back later and tries to save, save-result finds the test no longer pending and
-- tells the screen it's already saved, so it moves on.

create or replace function public.end_without_results(sequence_test_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_practice_id uuid := private.current_practice_id();
begin
  if caller_practice_id is null then
    raise exception 'Only an administrator can end a test' using errcode = '42501';
  end if;

  -- Only a test in the caller's practice, still pending, with a stop already waiting. The row lock makes a save
  -- finishing at the same moment either land first (then this finds nothing) or wait and find it not pending.
  update public.sequence_tests as test
  set status = 'not_given',
      live_scores = null
  where test.id = sequence_test_id
    and test.practice_id = caller_practice_id
    and test.status = 'pending'
    and test.stop_requested_at is not null;

  if not found then
    raise exception 'This test isn''t waiting for the client''s screen' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.end_without_results(uuid) from public, anon;
grant execute on function public.end_without_results(uuid) to authenticated;
