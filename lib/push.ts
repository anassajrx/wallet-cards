import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { adminClient } from "@/lib/supabase/admin";
import { isLang, tr } from "@/lib/i18n";
import { syncGoogleCard } from "@/lib/googleWallet";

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

type Sub = { id: string; card_id: string; endpoint: string; p256dh: string; auth: string };

export function pushConfigured() {
  return configure();
}

// Sends one payload (or a payload per sub) to many subscriptions, 50 at a time.
// Removes dead subscriptions and logs one row per card reached. Returns cards reached.
async function sendToSubs(subs: Sub[], kind: string, payloadFor: (s: Sub) => PushPayload) {
  const db = adminClient();
  const reached = new Set<string>();
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(
      subs.slice(i, i + 50).map(async (s) => {
        try {
          await sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify(payloadFor(s)),
            { TTL: 60 * 60 * 24 }
          );
          reached.add(s.card_id);
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
          else console.error("push failed", code);
        }
      })
    );
  }
  if (reached.size) {
    await db.from("notifications").insert([...reached].map((card_id) => ({ card_id, kind, channel: "webpush" })));
  }
  return reached.size;
}

// Sends a push to every device subscribed to this card.
export async function pushToCard(cardId: string, kind: string, payload: PushPayload) {
  if (!configure()) return 0;
  const { data: subs } = await adminClient()
    .from("push_subscriptions").select("id, card_id, endpoint, p256dh, auth").eq("card_id", cardId);
  return subs?.length ? sendToSubs(subs, kind, () => payload) : 0;
}

// All push subscriptions of a business's customers (with each card's token, for the link).
export async function businessSubscriptions(businessId: string) {
  const { data } = await adminClient()
    .from("push_subscriptions")
    .select("id, card_id, endpoint, p256dh, auth, card:cards!inner(public_token, program:programs!inner(business_id))")
    .eq("card.program.business_id", businessId);
  return (data ?? []) as unknown as (Sub & { card: { public_token: string } })[];
}

// Cards of a business that saved a Google Wallet card.
export async function businessWalletCards(businessId: string) {
  const { data } = await adminClient()
    .from("cards").select("id, public_token, program:programs!inner(business_id)")
    .eq("program.business_id", businessId).not("google_object_id", "is", null);
  return (data ?? []) as unknown as { id: string; public_token: string }[];
}

// How many customers a broadcast reaches (Web Push subscribers + Google Wallet cards).
export async function businessAudience(businessId: string) {
  const ids = new Set<string>();
  if (configure()) (await businessSubscriptions(businessId)).forEach((s) => ids.add(s.card_id));
  (await businessWalletCards(businessId)).forEach((c) => ids.add(c.id));
  return ids.size;
}

// Staff message to every reachable customer of a business. Returns customers reached.
export async function broadcastToBusiness(businessId: string, title: string, body: string) {
  let pushed = 0;
  if (configure()) {
    const subs = await businessSubscriptions(businessId);
    pushed = await sendToSubs(subs, "broadcast", (s) => ({
      title, body, url: `/c/${(s as Sub & { card: { public_token: string } }).card.public_token}`,
    }));
  }
  const wallet = await businessWalletCards(businessId);
  await Promise.all(wallet.map((c) => syncGoogleCard(c.public_token, { header: title, body })));
  return Math.max(pushed, 0) + wallet.length;
}

// Builds and sends the message after a stamp/redeem on a card: Web Push + Google Wallet update.
export async function notifyCardChange(token: string, action: "add" | "redeem", amount = 1) {
  const { data: card } = await adminClient()
    .from("cards")
    .select("*, program:programs(kind, goal, reward_text, business:businesses(name))")
    .eq("public_token", token)
    .maybeSingle();
  if (!card) return;
  const p = card.program as unknown as { kind: string; goal: number; reward_text: string; business: { name: string } };
  const lang = isLang(card.lang) ? card.lang : "fr"; // column added by migration 0003
  const url = `/c/${token}`;
  let msg: PushPayload;
  let walletMessage = false;
  if (action === "redeem") {
    msg = { title: p.business.name, body: tr(lang, "Merci ! Votre récompense « {reward} » a été utilisée.", { reward: tr(lang, p.reward_text) }), url };
  } else if (card.balance >= p.goal && card.balance - amount < p.goal) {
    msg = { title: `🎁 ${p.business.name}`, body: tr(lang, "Votre récompense est prête : {reward} !", { reward: tr(lang, p.reward_text) }), url };
    walletMessage = true; // Google limits wallet notifications, so only for rewards
  } else {
    const left = p.goal - (card.balance % p.goal);
    msg = { title: p.business.name, body: tr(lang, p.kind === "stamps" ? "Tampons : +{n}. Plus que {left} avant : {reward}." : "Points : +{n}. Plus que {left} avant : {reward}.", { n: amount, left, reward: tr(lang, p.reward_text) }), url };
  }
  await Promise.all([
    configure() ? pushToCard(card.id, action === "redeem" ? "redeem" : walletMessage ? "reward" : "stamp", msg) : Promise.resolve(0),
    syncGoogleCard(token, walletMessage ? { header: msg.title, body: msg.body } : undefined),
  ]);
}
