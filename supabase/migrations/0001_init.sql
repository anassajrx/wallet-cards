-- Wallet Cards — initial schema.
-- Multi-business from day one: any kind of business (café, restaurant, coiffure, magasin...).
-- Each business has its own programs; a program is either a STAMP card or a POINTS card.
-- Run in Supabase: SQL Editor > paste this file > Run (or `supabase db push` with the CLI).

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table public.businesses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  category    text not null default 'other'
              check (category in ('cafe','restaurant','salon','shop','beauty','gym','other')),
  logo_url    text,
  brand_color text not null default '#1f2937',
  created_at  timestamptz not null default now()
);

create table public.staff (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'staff' check (role in ('owner','staff')),
  created_at  timestamptz not null default now(),
  primary key (business_id, user_id)
);

create table public.programs (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id) on delete cascade,
  slug            text not null unique,          -- join link: /join/<slug>
  name            text not null,                 -- e.g. "Carte fidélité"
  kind            text not null default 'stamps' check (kind in ('stamps','points')),
  goal            int  not null default 10 check (goal > 0),  -- stamps or points needed for a reward
  reward_text     text not null,                 -- e.g. "1 café offert"
  card_color      text not null default '#1f2937',
  text_color      text not null default '#ffffff',
  stamp_icon      text not null default '★',     -- emoji/char shown in stamp slots
  reminder_days   int  not null default 21,      -- phase 5: remind after N inactive days
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);

create table public.customers (
  id          uuid primary key default gen_random_uuid(),
  first_name  text not null,
  phone       text,
  created_at  timestamptz not null default now()
);

create table public.cards (
  id               uuid primary key default gen_random_uuid(),
  program_id       uuid not null references public.programs(id) on delete cascade,
  customer_id      uuid not null references public.customers(id) on delete cascade,
  public_token     text not null unique default encode(gen_random_bytes(18), 'hex'),
  balance          int  not null default 0 check (balance >= 0),  -- current stamps or points
  rewards_earned   int  not null default 0,
  rewards_redeemed int  not null default 0,
  last_activity_at timestamptz not null default now(),
  -- Wallet integrations (filled in later phases; no schema rework needed)
  google_object_id text,
  apple_serial     text unique,
  apple_auth_token text,
  apple_push_token text,
  created_at       timestamptz not null default now()
);
create index cards_program_idx on public.cards(program_id);
create index cards_activity_idx on public.cards(last_activity_at);

create table public.stamp_events (
  id         bigint generated always as identity primary key,
  card_id    uuid not null references public.cards(id) on delete cascade,
  staff_id   uuid references auth.users(id) on delete set null,
  kind       text not null check (kind in ('add','redeem')),
  amount     int  not null,
  created_at timestamptz not null default now()
);
create index stamp_events_card_idx on public.stamp_events(card_id, created_at desc);

-- Phase 3: Web Push subscriptions (one card can have several devices)
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  card_id    uuid not null references public.cards(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- Phase 3/5: log of sent notifications (avoid duplicate reminders)
create table public.notifications (
  id         bigint generated always as identity primary key,
  card_id    uuid not null references public.cards(id) on delete cascade,
  kind       text not null,          -- 'stamp' | 'reward' | 'reminder'
  channel    text not null,          -- 'webpush' | 'google_wallet' | 'apple_wallet'
  created_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------
-- Customers never use the anon key directly: customer pages go through the server
-- (service role) and look cards up by public_token. Staff use their Supabase session.

alter table public.businesses         enable row level security;
alter table public.staff              enable row level security;
alter table public.programs           enable row level security;
alter table public.customers          enable row level security;
alter table public.cards              enable row level security;
alter table public.stamp_events       enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications      enable row level security;

create or replace function public.is_staff_of(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.staff s where s.business_id = b and s.user_id = auth.uid());
$$;

create policy "staff read own membership" on public.staff
  for select using (user_id = auth.uid());
create policy "staff read business" on public.businesses
  for select using (public.is_staff_of(id));
create policy "staff read programs" on public.programs
  for select using (public.is_staff_of(business_id));
create policy "staff read cards" on public.cards
  for select using (exists (select 1 from public.programs p
                            where p.id = cards.program_id and public.is_staff_of(p.business_id)));
create policy "staff read customers" on public.customers
  for select using (exists (select 1 from public.cards c join public.programs p on p.id = c.program_id
                            where c.customer_id = customers.id and public.is_staff_of(p.business_id)));
create policy "staff read events" on public.stamp_events
  for select using (exists (select 1 from public.cards c join public.programs p on p.id = c.program_id
                            where c.id = stamp_events.card_id and public.is_staff_of(p.business_id)));

-- ---------- Staff actions (atomic, permission-checked) ----------

-- Add stamps (stamp program) or points (points program). Returns the updated card.
create or replace function public.add_to_card(p_token text, p_amount int default 1)
returns public.cards
language plpgsql security definer set search_path = public as $$
declare
  c public.cards;
  prog public.programs;
  earned int;
begin
  if p_amount is null or p_amount < 1 or p_amount > 1000 then
    raise exception 'invalid amount';
  end if;
  select * into c from public.cards where public_token = p_token for update;
  if not found then raise exception 'card not found'; end if;
  select * into prog from public.programs where id = c.program_id;
  if not public.is_staff_of(prog.business_id) then raise exception 'not allowed'; end if;

  -- rewards_earned counts every time the balance crosses the goal
  earned := (c.balance + p_amount) / prog.goal - c.balance / prog.goal;

  update public.cards
     set balance = balance + p_amount,
         rewards_earned = rewards_earned + earned,
         last_activity_at = now()
   where id = c.id
  returning * into c;

  insert into public.stamp_events(card_id, staff_id, kind, amount)
  values (c.id, auth.uid(), 'add', p_amount);
  return c;
end $$;

-- Give the reward: removes `goal` from the balance.
create or replace function public.redeem_reward(p_token text)
returns public.cards
language plpgsql security definer set search_path = public as $$
declare
  c public.cards;
  prog public.programs;
begin
  select * into c from public.cards where public_token = p_token for update;
  if not found then raise exception 'card not found'; end if;
  select * into prog from public.programs where id = c.program_id;
  if not public.is_staff_of(prog.business_id) then raise exception 'not allowed'; end if;
  if c.balance < prog.goal then raise exception 'reward not reached'; end if;

  update public.cards
     set balance = balance - prog.goal,
         rewards_redeemed = rewards_redeemed + 1,
         last_activity_at = now()
   where id = c.id
  returning * into c;

  insert into public.stamp_events(card_id, staff_id, kind, amount)
  values (c.id, auth.uid(), 'redeem', prog.goal);
  return c;
end $$;

revoke all on function public.add_to_card(text,int) from public, anon;
revoke all on function public.redeem_reward(text) from public, anon;
grant execute on function public.add_to_card(text,int) to authenticated;
grant execute on function public.redeem_reward(text) to authenticated;
