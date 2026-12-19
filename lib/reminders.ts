import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { pushToCard } from "@/lib/push";

const DAY = 24 * 60 * 60 * 1000;

// Sends one reminder to customers inactive for `programs.reminder_days`.
// A card gets at most one reminder per inactivity period (checked in `notifications`).
export async function sendInactiveReminders(maxCards = 500) {
  const db = adminClient();
  const { data: programs } = await db
    .from("programs").select("id, kind, goal, reward_text, reminder_days, business:businesses(name)").eq("active", true);
  let sent = 0, checked = 0;

  for (const p of programs ?? []) {
    if (!p.reminder_days || p.reminder_days < 1) continue;
    const cutoff = new Date(Date.now() - p.reminder_days * DAY).toISOString();
    // Only cards with at least one push subscription.
    const { data: cards } = await db
      .from("cards")
      .select("id, public_token, balance, last_activity_at, push_subscriptions!inner(id)")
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
    const unit = p.kind === "stamps" ? "tampon" : "point";
    for (const c of cards) {
      checked++;
      const prev = lastReminder.get(c.id);
      if (prev && prev > c.last_activity_at) continue;
      const left = p.goal - (c.balance % p.goal);
      const body = c.balance >= p.goal
        ? `Votre récompense vous attend : ${p.reward_text} 🎁`
        : `Ça fait longtemps ! Plus que ${left} ${unit}${left > 1 ? "s" : ""} avant : ${p.reward_text}.`;
      sent += (await pushToCard(c.id, "reminder", { title: biz, body, url: `/c/${c.public_token}` })) ? 1 : 0;
    }
  }
  return { checked, sent };
}
