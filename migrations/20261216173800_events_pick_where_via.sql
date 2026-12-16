-- events: pick, where and via
--
-- The home page stops being a form: you tap what you want in tonight's sky. So:
--   pick   you tapped an object (level + interest; no story yet, no borough)
--   where  after "¡Lo encontré!", the optional "¿desde dónde lo viste?" (story + borough)
--   via    how you got there: the sky or the chips under it (pick); choosing a culture,
--          "Sorpréndeme", the library, the "other cultures" links or a campaign (story_open)
-- 'form' stays allowed so the version already deployed keeps counting until it is replaced.

alter table public.events drop constraint events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('story_open', 'found', 'form', 'pick', 'where'));

alter table public.events add column via text
  check (via in ('sky', 'chips', 'choose', 'surprise', 'library', 'others', 'campaign'));

grant insert (via) on public.events to anon;

-- Each kind carries what it is about, and nothing that belongs to another kind.
drop policy "events_insert_anon" on public.events;

create policy "events_insert_anon" on public.events for insert
  to anon with check (
    case kind
      when 'form'       then story_id is null
      when 'pick'       then story_id is null and level is not null and interest is not null and borough is null
      when 'story_open' then story_id is not null and borough is null
      when 'found'      then story_id is not null and borough is null
      when 'where'      then story_id is not null and borough is not null
      else false
    end
  );
