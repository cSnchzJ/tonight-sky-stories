-- create events table
--
-- Anonymous usage counter: which stories people open, how many tap "¡Lo encontré!",
-- what they pick in the form and which channel (?src=) brought them.
-- No personal data: no ids, no IP, no free text. Many visitors are minors.
--
-- Visitors (anon, with the publishable key) can only INSERT. Nobody reads rows through
-- the Data API; totals are read with `db query`, which runs as the admin role.

create table public.events (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('story_open', 'found', 'form')),
  story_id   text check (story_id ~ '^[a-z0-9-]+/[a-z0-9-]+$'),            -- e.g. pleyades/mexica-8-12
  level      text check (level in ('8-12', '13-18')),
  borough    text check (borough in (
               'alvaro-obregon', 'azcapotzalco', 'benito-juarez', 'coyoacan', 'cuajimalpa',
               'cuauhtemoc', 'gustavo-a-madero', 'iztacalco', 'iztapalapa', 'magdalena-contreras',
               'miguel-hidalgo', 'milpa-alta', 'tlahuac', 'tlalpan', 'venustiano-carranza',
               'xochimilco', 'edomex', 'fuera')),
  interest   text check (interest in ('moon', 'planets', 'stars', 'constellations')),
  src        text check (src ~ '^[a-z0-9_-]{1,40}$'),                        -- campaign channel
  created_at timestamptz not null default now()
);

create index events_created_at_idx on public.events (created_at);

alter table public.events enable row level security;

-- Insert-only for visitors. There is no SELECT, UPDATE or DELETE policy or grant, so the
-- Data API can't read, change or delete a row. The CHECK constraints above, not this policy,
-- limit what a row may contain.
create policy "events_insert_anon" on public.events for insert
  to anon with check (true);

-- Column grant: the client can't set id or created_at.
grant insert (kind, story_id, level, borough, interest, src) on public.events to anon;
