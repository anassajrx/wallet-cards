# Wallet Cards — Roadmap

Digital loyalty cards for **any kind of business** (café, restaurant, coiffure, magasin, beauté, salle de sport...),
in the spirit of Rewardly: a customer scans a QR at the counter, gets a loyalty card on their phone, staff add
stamps or points, customers get reward and reminder notifications.

**This file is the single source of truth for any agent or developer picking up the work.
Update it at the end of every batch** (status, decisions, what's next).

Legend: ✅ done · 🟡 in progress · ⬜ not started · ⏸ blocked on owner

---

## Decisions (keep these unless the owner changes them)

| Topic | Decision | Why |
|---|---|---|
| Hosting | **Vercel** (Next.js App Router, TypeScript) | Owner's preference; free tier fits one café. |
| Database + staff auth | **Supabase** (Postgres + Auth, email/password for staff) | Owner already uses React + Supabase + Vercel. Cloudflare not needed. |
| iPhone customers | **Free web card (PWA)** added to Home Screen from Safari, **Web Push** (iOS 16.4+, only after install + tap Allow) | No paid Apple Developer account yet. |
| Apple Wallet (.pkpass) | **Later**, once a client pays for the Apple Developer account | Data model already has `apple_*` columns on `cards`, so no rework. |
| Android customers | **Google Wallet loyalty cards** via Google Wallet API (free; needs issuer account + publishing approval) | Real wallet card on Android. |
| Scope | **General service for any business type** (owner, 2026-12-19). Schema is multi-business from day one; first batches are tested with one demo business. Owner dashboard + business signup come later. | Owner wants one product for restaurants, coiffure, magasins... |
| Reward rules | Each program is either **stamps** (e.g. 10 visits → reward) or **points** (staff adds N points, goal → reward). Each program has its own card design (colors, icon, reward text). | Fits cafés and salons (stamps) and shops (points). |
| Customer identity | No customer login. Each card has an unguessable `public_token`; the card URL is `/c/<token>` | Zero friction at the counter. |
| Language | Screens in **French** (Moroccan café market, like Rewardly) | Easy to translate later. |
| Secrets | Only in Vercel env vars / `.env.local`; see `.env.example` | Repo is public. |

## Data model (Supabase, `supabase/migrations/`)

- `businesses` — any business: name, slug, `category` (cafe/restaurant/salon/shop/beauty/gym/other), brand color, logo.
- `staff` — links a Supabase Auth user to a business (`owner` / `staff`).
- `programs` — a loyalty program: `kind` = stamps|points, `goal`, `reward_text`, card colors, stamp icon, `reminder_days`. Join link: `/join/<program slug>`.
- `customers` — name, optional phone.
- `cards` — a customer's card in a program: `balance` (stamps or points), `rewards_earned`, `rewards_redeemed`, `public_token`, `last_activity_at`,
  plus wallet fields `google_object_id`, `apple_serial`, `apple_auth_token`, `apple_push_token`.
- `stamp_events` — audit log of +stamp / redeem actions (who, when).
- `push_subscriptions` — Web Push subscriptions per card (phase 3).
- `notifications` — log of sent pushes/reminders, prevents duplicates (phase 3/5).
- DB functions: `add_to_card(token, amount)`, `redeem_reward(token)` — atomic, and check the caller is staff of the card's business.

## Flows

1. **Join**: business prints a QR → `/join/<program>` → customer types first name (+ optional phone) → card created → redirect to `/c/<token>`.
2. **Card**: `/c/<token>` shows stamps, reward progress, a QR code, "Add to Home Screen" help (iPhone) and later "Add to Google Wallet" (Android).
3. **Stamp / points**: staff logged in on their phone scans the customer's QR with the normal camera → opens `/staff/card/<token>` → taps **+1 tampon** (or enters points) or **Offrir la récompense**.
4. **Notify** (phase 3+): push when a stamp is added / reward ready; reminders for inactive customers.

---

## Phases

### Phase 1 — Foundation 🟡
- ✅ Next.js app skeleton, env example, this roadmap
- ✅ Supabase schema migration (`supabase/migrations/0001_init.sql`) + demo seed (`supabase/seed.sql`)
- ⬜ Customer join page `/join/[slug]`
- ⬜ Customer card page `/c/[token]` with QR + PWA manifest (Add to Home Screen)
- ⬜ Staff login `/staff/login` + card page `/staff/card/[token]` (+1 stamp, redeem reward)
- ⬜ Deploy notes (Vercel + Supabase)

### Phase 2 — Staff scanner ⬜
- In-app camera QR scanner at `/staff` (for phones whose camera app doesn't open links), recent activity list.

### Phase 3 — Web Push for the iPhone/web card ⬜
- Service worker, VAPID keys, subscribe button on `/c/[token]`, send push on stamp/reward.

### Phase 4 — Google Wallet ⬜
- Loyalty class per program, loyalty object per card, "Add to Google Wallet" save link, update object on stamp.

### Phase 5 — Inactive-customer reminders ⬜
- Vercel Cron → `/api/cron/reminders` sends a push (and Google Wallet message) to cards inactive for N days.

### Later
- Multi-business owner dashboard + signup, program editor, stats.
- Apple Wallet `.pkpass` (needs paid Apple Developer account + pass certificate).

---

## How to run locally
```bash
cp .env.example .env.local   # fill Supabase values
npm install
npm run dev                  # http://localhost:3000
```

## Batch log
- **Batch 1 (2026-12-19)** — started: skeleton + roadmap.
