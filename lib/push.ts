import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { adminClient } from "@/lib/supabase/admin";

export type PushPayload = { title: string; body: string; url: string };

let configured: boolean | null = null;
function configure(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";
  configured = Boolean(pub && priv);
  if (configured) setVapidDetails(subject, pub!, priv!);
  return configured;
}

// Sends a push to every device subscribed to this card. Removes dead subscriptions.
export async function pushToCard(cardId: string, kind: string, payload: PushPayload) {
  if (!configure()) return;
  const db = adminClient();
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("card_id", cardId);
  if (!subs?.length) return;
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24 }
        );
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
        else console.error("push failed", code);
      }
    })
  );
  if (sent) await db.from("notifications").insert({ card_id: cardId, kind, channel: "webpush" });
}

// Builds and sends the message after a staff action on a card.
export async function notifyCardChange(token: string, action: "add" | "redeem", amount = 1) {
  if (!configure()) return;
  const { data: card } = await adminClient()
    .from("cards")
    .select("id, balance, program:programs(kind, goal, reward_text, business:businesses(name))")
    .eq("public_token", token)
    .maybeSingle();
  if (!card) return;
  const p = card.program as unknown as { kind: string; goal: number; reward_text: string; business: { name: string } };
  const unit = p.kind === "stamps" ? "tampon" : "point";
  const url = `/c/${token}`;
  if (action === "redeem") {
    return pushToCard(card.id, "redeem", { title: p.business.name, body: `Merci ! Votre récompense « ${p.reward_text} » a été utilisée.`, url });
  }
  if (card.balance >= p.goal && card.balance - amount < p.goal) {
    return pushToCard(card.id, "reward", { title: `🎁 ${p.business.name}`, body: `Votre récompense est prête : ${p.reward_text} !`, url });
  }
  const left = p.goal - (card.balance % p.goal);
  return pushToCard(card.id, "stamp", {
    title: p.business.name,
    body: `+${amount} ${unit}${amount > 1 ? "s" : ""} ! Plus que ${left} avant : ${p.reward_text}.`,
    url,
  });
}
