-- Demo data: one business with a stamp program. Safe to run once after 0001_init.sql.
insert into public.businesses (name, slug, category, brand_color)
values ('Café Démo', 'cafe-demo', 'cafe', '#6b4226')
on conflict (slug) do nothing;

insert into public.programs (business_id, slug, name, kind, goal, reward_text, card_color, text_color, stamp_icon)
select id, 'cafe-demo', 'Carte fidélité', 'stamps', 10, '1 café offert', '#6b4226', '#fff8ee', '☕'
from public.businesses where slug = 'cafe-demo'
on conflict (slug) do nothing;

-- Make a staff account:
-- 1) Supabase Dashboard > Authentication > Users > Add user (email + password, auto-confirm).
-- 2) Then run (replace the email):
-- insert into public.staff (business_id, user_id, role)
-- select b.id, u.id, 'owner' from public.businesses b, auth.users u
-- where b.slug = 'cafe-demo' and u.email = 'staff@example.com';
