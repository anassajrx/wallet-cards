import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { pushConfigured, pushToCard } from "@/lib/push";
import { isLang, tr } from "@/lib/i18n";
import { syncGoogleCard } from "@/lib/googleWallet";

const DAY = 24 * 60 * 60 * 1000;

// Sends one reminder to customers inactive for `programs.reminder_days`.
// A card gets at most one reminder per inactivity period (checked in `notifications`).
export async function sendInactiveReminders(maxCards = 500) {
  const db = adminClient();
  const { data: programs } = await db
    .from("programs").select("id, kind, goal, reward_text, reminder_days, business:businesses(*)").eq("active", true);
  let sent = 0, checked = 0;

  for (const p of programs ?? []) {
    if ((p.business as unknown as { suspended?: boolean }).suspended) continue;
    if (!p.reminder_days || p.reminder_days < 1) continue;
    const cutoff = new Date(Date.now() - p.reminder_days * DAY).toISOString();
    // Cards reachable by Web Push or Google Wallet.
    const { data: cards } = await db
      .from("cards")
      .select("*, push_subscriptions(id)")
      .eq("program_id", p.id)
      .lt("last_activity_at", cutoff)
      .limit(maxCards);
    if (!cards?.length) continue;

    // Skip cards already reminded since their last visit.
    const { data: done } = await db
      .from("notifications").select("card_id, created_at")
      .eq("kind", "reminder").in("card_id", cards.map((c) => c.id));
    const lastReminder = new Map<string, string>();
    for (const n of done ?? []) if ((lastReminder.get(n.card_id) ?? "") < n.created_at) lastReminder.set(n.card_id, n.created_at);

    const biz = (p.business as unknown as { name: string }).name;
    for (const c of cards) {
      checked++;
      const prev = lastReminder.get(c.id);
      if (prev && prev > c.last_activity_at) continue;
      const left = p.goal - (c.balance % p.goal);
      const lang = isLang(c.lang) ? c.lang : "fr"; // column added by migration 0003
      const body = c.balance >= p.goal
        ? tr(lang, "Votre récompense vous attend : {reward} 🎁", { reward: tr(lang, p.reward_text) })
        : tr(lang, "Ça fait longtemps ! Plus que {left} avant : {reward}.", { left, reward: tr(lang, p.reward_text) });
      const hasPush = (c.push_subscriptions as unknown as unknown[]).length > 0;
      if (!hasPush && !c.google_object_id) continue;
      const pushed = hasPush && pushConfigured()
        ? await pushToCard(c.id, "reminder", { title: biz, body, url: `/c/${c.public_token}` }) : 0;
      if (c.google_object_id) {
        await syncGoogleCard(c.public_token, { header: biz, body });
        if (!pushed) await db.from("notifications").insert({ card_id: c.id, kind: "reminder", channel: "google_wallet" });
      }
      sent++;
    }
  }
  return { checked, sent };
}
