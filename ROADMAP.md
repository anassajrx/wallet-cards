# Wallet Cards — Roadmap

Digital loyalty cards for **any kind of business** (café, restaurant, coiffure, magasin, beauté, salle de sport...),
in the spirit of Rewardly: a customer scans a QR at the counter, gets a loyalty card on their phone, staff add
stamps or points, customers get reward and reminder notifications.

**This file is the single source of truth for any agent or developer picking up the work.
Update it at the end of every batch** (status, decisions, what's next).

Legend: ✅ done · 🟡 in progress · ⬜ not started · ⏸ blocked on owner

---

## Live
- Production: **https://wallet-ma.vercel.app** (older alias: wallet-cards-three.vercel.app) (staff: `/staff`, demo join: `/join/cafe-demo`). `NEXT_PUBLIC_APP_URL` must be exactly this.
- Supabase project ref: `spxhphyiljrcimdttuow` (uses the new `sb_publishable_` / `sb_secret_` keys).

## Decisions (keep these unless the owner changes them)

**Git: work and push directly on `main`, no other branches** (owner, 2026-12-21). Every push updates the live site, so build first.

| Topic | Decision | Why |
|---|---|---|
| Hosting | **Vercel** (Next.js App Router, TypeScript) | Owner's preference; free tier fits one café. |
| Database + staff auth | **Supabase** (Postgres + Auth, email/password for staff) | Owner already uses React + Supabase + Vercel. Cloudflare not needed. |
| iPhone customers | **Free web card (PWA)** added to Home Screen from Safari, **Web Push** (iOS 16.4+, only after install + tap Allow) | No paid Apple Developer account yet. |
| Apple Wallet (.pkpass) | **Later**, once a client pays for the Apple Developer account | Data model already has `apple_*` columns on `cards`, so no rework. |
| Android customers | **Same as iPhone: web card on the Home Screen** (owner, 2026-12-21). Google Wallet is **parked**: no button in the UI, code kept in `lib/googleWallet.ts` and off without its env vars. | Owner does not want a verified Google Wallet business account for now. |
| Scope | **General service for any business type** (owner, 2026-12-19). Schema is multi-business from day one; first batches are tested with one demo business. Owner dashboard + business signup come later. | Owner wants one product for restaurants, coiffure, magasins... |
| Reward rules | Each program is either **stamps** (e.g. 10 visits → reward) or **points** (staff adds N points, goal → reward). Each program has its own card design (colors, icon, reward text). | Fits cafés and salons (stamps) and shops (points). |
| Customer identity | No customer login. Each card has an unguessable `public_token`; the card URL is `/c/<token>` | Zero friction at the counter. |
| Language | **French and Arabic (RTL), no English** (owner, 2026-12-21). French text is the key: `t("...")`, Arabic in `lib/ar.ts`. Every new string needs its Arabic line. | Moroccan market. |
| Design | Parker-inspired: white paper, electric blue `#5196fe`, one ember `#f9754e` action per page, parchment panels, 24px cards, pill buttons, Inter + one italic word on the landing headline (Newsreader stands in for Gambetta), IBM Plex Sans Arabic. Tokens in `app/globals.css`. **Mobile-first, app-like** for customers and staff (bottom tabs). | Owner, 2026-12-21. |
| Owner works **browser-only** | Never ask the owner to run anything on a computer (no terminal, no npx). Every owner step must be doable in a browser: Vercel/Supabase/Google consoles, or a setup page in this app (e.g. `/staff/setup/vapid`). | Owner's rule (2026-12-19). |
| Speed | Functions run in **Frankfurt (`fra1`, `vercel.json`)**, next to the Supabase database (`eu-central-1`). Keep them together. Sessions are verified locally (`getClaims`), staff tabs are preloaded and cached 60 s. | Was 1 s per tab from Washington. |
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

### Phase 1 — Foundation ✅ (deployed by owner 2026-12-19)
- ✅ Next.js 16 app skeleton (App Router, TS, `proxy.ts` refreshes staff session), env example, this roadmap
- ✅ Supabase schema migration (`supabase/migrations/0001_init.sql`) + demo seed (`supabase/seed.sql`). Tested in PGlite: add, reward count, redeem, permission check.
- ✅ Customer join page `/join/[slug]` (first name + optional phone; cookie remembers the card on that device)
- ✅ Customer card page `/c/[token]`: stamps or points, QR for staff, auto-refresh every 10 s, per-card PWA manifest + icons, iPhone/Android "Add to Home Screen" help
- ✅ Staff login `/staff/login` (Supabase email+password), home `/staff` (paste code, join links), printable join QR `/staff/qr/[slug]`
- ✅ Staff card page `/staff/card/[token]`: +1 stamp or +N points, "Offrir la récompense", last 5 events
- ✅ Deploy notes (below)

### Phase 2 — Staff scanner ✅ (code done, needs a real-phone test)
- ✅ In-app camera QR scanner `/staff/scan` (getUserMedia + `jsqr`, works on iPhone Safari; decode tested offline)
- ✅ "Scanner la carte suivante" button after adding stamps; recent activity (last 10) on `/staff`

### Phase 3 — Web Push for the iPhone/web card ✅ (owner confirmed a push on iPhone, 2026-12-19)
- ✅ Service worker `public/sw.js` (shows push, tap opens the card)
- ✅ `PushButton` on `/c/[token]`: "Activer les notifications"; hidden on iPhone until the card runs from the Home Screen (iOS rule)
- ✅ `POST /api/push/subscribe` stores the subscription (service role, by card token)
- ✅ `lib/push.ts`: after +stamp/points → "+1 tampon ! Plus que N…", goal reached → "🎁 Votre récompense est prête", redeem → "Merci !". Sent with `after()` so staff don't wait; dead subscriptions (404/410) are deleted; sends logged in `notifications`
- Push is silently off until `NEXT_PUBLIC_VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` + `VAPID_SUBJECT` are set on Vercel (then redeploy).
- ✅ `/staff/setup/vapid` (staff login): generates the VAPID key pair in the browser with Web Crypto, Copy buttons, nothing sent to the server.

### Phase 3b — Staff messages ✅ (code done, needs owner test)
- ✅ `/staff/broadcast`: staff write a title + message → confirm step shows the exact number of subscribed customers → send to all of their business's subscribed customers. Membership checked server-side; each card reached is logged in `notifications` (kind `broadcast`). Limits: title 60, message 200 chars.

### Phase 3c — Three stamping modes, owner switches anytime ✅ (code done; ⏸ run migration 0002) (owner decision 2026-12-19)
1. **staff_scan** (default): staff scan the customer's card QR (current flow).
2. **live_qr**: a staff phone/tablet shows a QR that changes every ~30 s and works once; the customer scans it.
3. **sticker**: one printed QR per program; the customer scans it; one stamp per customer per N hours (owner sets N).
Staff scanning always keeps working in every mode.
- ✅ DB `supabase/migrations/0002_stamp_modes.sql` (⏸ owner must run it in Supabase SQL Editor): `businesses.stamp_mode`, `sticker_cooldown_hours`, `programs.sticker_code`, table `stamp_codes`, functions `create_stamp_code` (staff) and `self_stamp` (server only). Tested in PGlite (mode off, sticker + cooldown, live code once, expiry).
- ✅ `/staff/settings` (owner only): pick the mode, cooldown hours, show/print the sticker QR, regenerate it.
- ✅ `/staff/counter`: live QR, new code every 25 s and right after each use; points programs set the amount.
- ✅ Customer: card page shows "Scanner le QR du comptoir" (in-app scanner) when mode ≠ staff_scan; scanning with the phone camera opens `/s/<code>` → one tap "Ajouter mon tampon" (uses the card cookie set at join; otherwise explains how to open the card). Push sent after each self-stamp.

### Phase 4 — Google Wallet 🅿️ PARKED by owner 2026-12-21 (code kept, button removed)
- ✅ `lib/googleWallet.ts` (no extra packages; RS256 JWTs signed with node:crypto)
  - Class id `<issuer>.prog_<program uuid without dashes>`, object id `<issuer>.card_<card uuid without dashes>`
  - Save link: `/c/[token]/google-wallet` stores `cards.google_object_id` and redirects to `https://pay.google.com/gp/v/save/<jwt>`; the JWT contains the class + object (Google creates them on save)
  - Stamp/points/redeem → PATCH balance on the object; reward ready, staff broadcasts and reminders → `addMessage` (phone notification; Google limits these per day)
- ✅ Card page shows "Ajouter à Google Wallet" (hidden on iPhone) once env vars are set; `/staff/setup/vapid` shows config status
- Owner setup (browser only):
  1. https://pay.google.com/business/console → Google Wallet API → create the issuer account → copy the **Issuer ID**.
  2. https://console.cloud.google.com → new project → APIs & Services → enable **Google Wallet API**.
  3. IAM & Admin → Service Accounts → Create (no roles needed) → Keys → Add key → JSON (a file downloads; open it in a browser tab and copy everything).
  4. Back in the Wallet Console → Users → invite the service account email (`…@….iam.gserviceaccount.com`) as **Developer**.
  5. Vercel env vars: `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SERVICE_ACCOUNT_JSON` (paste the whole JSON) → Redeploy.
  6. Test with the owner's own Google account on Android (demo mode only allows the issuer's users/test accounts). Later: "Request publishing access" in the Wallet Console so every customer can save cards.
- Later: use Google's official "Add to Google Wallet" badge image (brand guidelines) before going public.

### Phase 5 — Inactive-customer reminders ✅ (code done; ⏸ owner adds `CRON_SECRET`)
- ✅ `vercel.json` cron: daily 10:00 UTC → `GET /api/cron/reminders` (requires `Authorization: Bearer $CRON_SECRET`, which Vercel sends itself once the env var exists)
- ✅ `lib/reminders.ts`: cards with a push subscription and no activity for `programs.reminder_days` (default 21) get one push per inactivity period ("Plus que N tampons…" or "Votre récompense vous attend"); logged as `reminder` in `notifications`
- ✅ `CRON_SECRET` generator on `/staff/setup/vapid` (browser-only)
- Later: Google Wallet message for Android cards once Phase 4 exists; per-business reminder text/days editor.

### Phase 6 — Self-serve businesses ✅ code (⏸ owner sets Supabase auth URLs, then test)
- ✅ `/staff/settings/program/[id]` card editor (owner): business name, type, logo link, card name, stamps or points, goal, reward, colors, stamp emoji, reminder days, live preview
- ✅ `/signup` (email + password, Supabase email confirmation) → `/auth/callback` (PKCE code exchange) → `/staff/onboarding` creates the business + a starter card from `lib/categories.ts` + owner row. One business per account for now.
- Owner setup (browser): Supabase → Authentication → URL Configuration: Site URL `https://wallet-ma.vercel.app`, Redirect URLs add `https://wallet-ma.vercel.app/auth/callback`. Supabase's built-in email sender only sends a few emails per hour: for real launches add custom SMTP (Authentication → Emails), or turn off "Confirm email" while testing.
- Not yet: Google Wallet class isn't re-synced when the owner edits the card (only objects are patched); inviting extra staff accounts; stats.

### Phase 7 — Home Screen first, redesign, French/Arabic ✅ code (⏸ owner tests on phones, runs migration 0003)
- ✅ `components/InstallGuide.tsx`: sheet opens by itself on the card page (max 3 times, at most once a day), plus a permanent panel. Android: real one-tap install through `beforeinstallprompt` (kept early by a script in `app/layout.tsx`), manual steps if the browser does not offer it. iPhone: illustrated steps (Safari before/after iOS 26, Chrome iOS); Apple has no automatic install. Instagram/Facebook/TikTok browsers: open in Chrome / copy the link for Safari.
- ✅ Per-card icon `/c/[token]/icon/[size]` (business color + stamp emoji) and installable manifest; staff area is its own app (`/staff.webmanifest`).
- ✅ iPhone gives an installed app empty cookies: the manifest start URL carries `?l0=<lang>` and `proxy.ts` restores the language.
- ✅ `cards.lang` (migration `0003_card_lang.sql`): push messages and reminders in the customer's language. Without it they stay in French.
- ✅ Staff bottom tabs, `/staff/qr` (all QR codes), two numbers on the home page (cards, visits over 7 days). `/staff/setup/vapid` stays French (technical, used once).

- ✅ `components/InstallSteps.tsx` (batch 13): when there is no one-tap install, still pictures of the buttons to tap, in order. No arrow and no animation: browsers put the share button in different places, so never say where it is.

### Phase 8 — Super admin ✅ code (⏸ owner runs migration 0004 and adds their account)
- ✅ `/staff/admin` (short link `/admin`): all businesses with search and totals; create a business with its owner login; per business: open its space as owner, add/remove logins, set passwords, suspend/reactivate, delete (name typed to confirm).
- ✅ Role = a row in `platform_admins`, written only from the Supabase SQL Editor (`0004_super_admin.sql`). Every admin page/action calls `requirePlatformAdmin()`; anyone else gets a 404.
- ✅ "Ouvrir son espace" sets the `admin_business` cookie; `requireStaff()` then returns only that business. A super admin's session can read every business, so **always filter staff queries by business id**, never rely on RLS alone.
- ✅ `businesses.suspended`: team locked out (`/staff/suspended`), no new cards, self-stamps or reminders.

### Later
- Owner dashboard stats, staff invitations, several cards per business.
- Apple Wallet `.pkpass` (needs paid Apple Developer account + pass certificate).

---

## Code map
- `supabase/migrations/` schema · `supabase/seed.sql` demo business
- `lib/supabase/admin.ts` service-role client (server only) · `lib/supabase/server.ts` staff session client · `lib/staff.ts` `requireStaff()`
- `components/LoyaltyCard.tsx` card visual (stamps or points)
- `app/join/[slug]` join · `app/c/[token]` customer card (+ `manifest.webmanifest` route) · `app/staff/*` staff area
- `app/icon/[[...size]]` app icon · `lib/i18n.ts`, `lib/lang.ts`, `lib/ar.ts`, `components/LangProvider.tsx` languages

## Deploy (owner steps, one time)
1. **Supabase**: create a project (free) → SQL Editor → run `supabase/migrations/0001_init.sql`, then `supabase/seed.sql`.
2. **Staff account**: Authentication → Users → Add user (email + password, auto-confirm). Then run the `insert into public.staff ...` snippet at the end of `seed.sql` with that email.
3. **Vercel**: New Project → import `anassajrx/wallet-cards` (framework auto-detected: Next.js).
   Environment Variables (from Supabase → Project Settings → API): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` (secret!), and `NEXT_PUBLIC_APP_URL` = the Vercel URL (e.g. `https://wallet-cards.vercel.app`). Deploy.
4. Test: open `/staff`, log in, tap "Afficher le QR d'inscription", scan it with a phone, get a card, then scan the card QR with the staff phone and tap "+1 tampon".

## How to run locally
```bash
cp .env.example .env.local   # fill Supabase values
npm install
npm run dev                  # http://localhost:3000
```

## Batch log
- **Batch 14 (2026-12-24)** — A full card keeps all its stamps until the reward is given (extra stamps show as "+n"). Promo reel screenshots in `docs/reel-screens/`.
- **Batch 13 (2026-12-22)** — Animated guide replaced by a static one (the arrow pointed at the wrong side on a real iPhone).
- **Batch 12 (2026-12-22)** — Speed: server moved to Frankfurt, local session check, preloaded tabs, instant loading state.
- **Batch 11 (2026-12-22)** — Animated Home Screen guide (arrow + tap demo), "Voir plus" step for recent iPhones.
- **Batch 10 (2026-12-21)** — Super admin (Phase 8). Permission rules tested in PGlite, pages in Chromium with a mock Supabase.
- **Batch 9 (2026-12-21)** — Google Wallet parked; Home Screen install guide for iPhone and Android; mobile-first redesign; French + Arabic (Phase 7). Tested in Chromium with iPhone/Android profiles against a mock Supabase, not yet on real phones. Agents can now open the live site.
- **Batch 8 (2026-12-20)** — Card editor + self-serve sign-up/onboarding (Phase 6).
- **Batch 7 (2026-12-19)** — Phase 4 Google Wallet code (save link, live balance, messages for rewards/broadcasts/reminders).
- **Batch 6 (2026-12-19)** — Three stamping modes + owner settings + counter screen (Phase 3c).
- **Batch 5 (2026-12-19)** — Phase 5 reminders (daily cron).
- **Batch 4 (2026-12-19)** — Owner got a push on iPhone. Added `/staff/broadcast` (custom message to all subscribed customers). Waiting on owner's choice for customer-side stamping.
- **Batch 3 (2026-12-19)** — Owner reported the site works. Phase 3 Web Push code (waiting on VAPID env vars).
- **Batch 2 (2026-12-19)** — Owner deployed (Supabase project + Vercel, new `sb_publishable_`/`sb_secret_` keys — supported by supabase-js ≥2.5x, used as ANON / SERVICE_ROLE env vars). Phase 2 scanner + recent activity. Agents in the cloud container cannot open `*.vercel.app` (network block), so live tests are done by the owner on phones.
- **Batch 1 (2026-12-19)** — Phase 1 done: schema (multi-business, stamps/points), join, customer card, staff login, add stamp/points, redeem, join QR poster. Build passes (`next build`). Not yet tested against a real Supabase project (waiting on owner's Supabase + Vercel setup).

## Next batch (start here)
0. ✅ Migration 0003 run (2026-12-21). ⏸ Owner runs `0004_super_admin.sql` + the insert at its end, and tests the install on a real iPhone and Android, in both languages.
1. ⏸ Owner sets the Supabase auth URLs (Phase 6) and tests sign-up → onboarding → card editor.
2. Then: rate limit on `/join` and `/signup`, staff invitations (owner adds an employee by email), fuller owner stats page (rewards given, trend).

## Known gaps / ideas
- No rate limit on `/join` (anyone can create cards); add a simple limit (e.g. Vercel firewall rule or Supabase function) before going public.
- Extra staff accounts are still added by hand in Supabase (owners now sign up themselves).
- Anyone can sign up and create a business (no approval step yet).
- One card per device per program via cookie; no phone-number dedupe yet.
