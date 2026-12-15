-- events insert policy requires story
--
-- Replace the always-true insert policy with a real rule: an open or a "found" must say
-- which story it was. Form events carry no story.

drop policy "events_insert_anon" on public.events;

create policy "events_insert_anon" on public.events for insert
  to anon with check (kind = 'form' or story_id is not null);
