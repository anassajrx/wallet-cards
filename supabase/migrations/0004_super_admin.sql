-- Super admins manage every business (/staff/admin). Businesses can be suspended.
-- Run in Supabase: SQL Editor > paste > Run (after 0003). Then add the first super admin (see the end).

create table if not exists public.platform_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- No policy: only the server and the SQL Editor can read or change this table.
alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from anon, authenticated;
grant select on public.platform_admins to service_role;

alter table public.businesses add column if not exists suspended boolean not null default false;

-- Staff of a suspended business lose access; super admins have access to every business.
create or replace function public.is_staff_of(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.platform_admins a where a.user_id = auth.uid())
      or exists(select 1 from public.staff s join public.businesses z on z.id = s.business_id
                where s.business_id = b and s.user_id = auth.uid() and not z.suspended);
$$;

-- First super admin: replace the email with the one used at /staff/login, then run:
-- insert into public.platform_admins (user_id)
-- select id from auth.users where lower(email) = lower('you@example.com') on conflict do nothing
-- returning 'super admin added' as result;
