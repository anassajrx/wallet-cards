-- Language of each customer's card (fr / ar), so push notifications and reminders arrive in the right language.
-- Run in Supabase: SQL Editor > paste > Run (after 0002). The app works without it (messages stay in French).
alter table public.cards
  add column if not exists lang text not null default 'fr' check (lang in ('fr','ar'));
