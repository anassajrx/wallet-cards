-- Three stamping modes per business; the owner can switch anytime:
--   staff_scan : staff scan the customer's card (always works, in every mode)
--   live_qr    : a staff screen shows a QR that changes every ~30 s and works once; the customer scans it
--   sticker    : one printed QR per program; one stamp per customer every N hours
-- Run in Supabase: SQL Editor > paste > Run (after 0001_init.sql).

alter table public.businesses
  add column if not exists stamp_mode text not null default 'staff_scan'
    check (stamp_mode in ('staff_scan','live_qr','sticker')),
  add column if not exists sticker_cooldown_hours int not null default 4
    check (sticker_cooldown_hours between 1 and 720);

alter table public.programs
  add column if not exists sticker_code text unique default encode(gen_random_bytes(16), 'hex');
update public.programs set sticker_code = encode(gen_random_bytes(16), 'hex') where sticker_code is null;

alter table public.stamp_events drop constraint if exists stamp_events_kind_check;
alter table public.stamp_events add constraint stamp_events_kind_check check (kind in ('add','redeem','self'));

-- One-time codes shown on the counter screen (live_qr mode).
create table if not exists public.stamp_codes (
  code        text primary key default encode(gen_random_bytes(16), 'hex'),
  program_id  uuid not null references public.programs(id) on delete cascade,
  amount      int  not null default 1 check (amount between 1 and 1000),
  created_by  uuid references auth.users(id) on delete set null,
  expires_at  timestamptz not null default now() + interval '45 seconds',
  used_at     timestamptz,
  used_by     uuid references public.cards(id) on delete set null
);
create index if not exists stamp_codes_program_idx on public.stamp_codes(program_id, expires_at desc);
alter table public.stamp_codes enable row level security;

-- Staff: create a live code for one of their programs.
create or replace function public.create_stamp_code(p_program uuid, p_amount int default 1)
returns public.stamp_codes
language plpgsql security definer set search_path = public as $$
declare
  prog public.programs;
  sc public.stamp_codes;
begin
  select * into prog from public.programs where id = p_program;
  if not found or not public.is_staff_of(prog.business_id) then raise exception 'not allowed'; end if;
  delete from public.stamp_codes where program_id = p_program and expires_at < now() - interval '1 day';
  insert into public.stamp_codes(program_id, amount, created_by)
  values (p_program, greatest(1, least(coalesce(p_amount, 1), 1000)), auth.uid())
  returning * into sc;
  return sc;
end $$;

-- Customer: use a counter code (live or sticker) on their card. Called by the server (service role) only.
-- Returns the card; raises 'mode off' | 'bad code' | 'expired' | 'used' | 'cooldown' | 'card not found'.
create or replace function public.self_stamp(p_card_token text, p_code text)
returns public.cards
language plpgsql security definer set search_path = public as $$
declare
  c public.cards;
  prog public.programs;
  biz public.businesses;
  sc public.stamp_codes;
  amt int := 1;
  earned int;
begin
  select * into c from public.cards where public_token = p_card_token for update;
  if not found then raise exception 'card not found'; end if;
  select * into prog from public.programs where id = c.program_id;
  select * into biz from public.businesses where id = prog.business_id;

  if biz.stamp_mode = 'live_qr' then
    select * into sc from public.stamp_codes where code = p_code for update;
    if not found or sc.program_id <> prog.id then raise exception 'bad code'; end if;
    if sc.used_at is not null then raise exception 'used'; end if;
    if sc.expires_at < now() then raise exception 'expired'; end if;
    update public.stamp_codes set used_at = now(), used_by = c.id where code = sc.code;
    amt := sc.amount;
  elsif biz.stamp_mode = 'sticker' then
    if prog.sticker_code is null or p_code <> prog.sticker_code then raise exception 'bad code'; end if;
    if exists (select 1 from public.stamp_events e where e.card_id = c.id and e.kind = 'self'
               and e.created_at > now() - make_interval(hours => biz.sticker_cooldown_hours)) then
      raise exception 'cooldown';
    end if;
  else
    raise exception 'mode off';
  end if;

  earned := (c.balance + amt) / prog.goal - c.balance / prog.goal;
  update public.cards
     set balance = balance + amt, rewards_earned = rewards_earned + earned, last_activity_at = now()
   where id = c.id
  returning * into c;
  insert into public.stamp_events(card_id, staff_id, kind, amount) values (c.id, null, 'self', amt);
  return c;
end $$;

revoke all on function public.create_stamp_code(uuid,int) from public, anon;
grant execute on function public.create_stamp_code(uuid,int) to authenticated;
revoke all on function public.self_stamp(text,text) from public, anon, authenticated;
