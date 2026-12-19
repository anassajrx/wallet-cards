import { adminClient } from "@/lib/supabase/admin";

// Saves a Web Push subscription for a card. Body: { token, subscription }
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = String(body?.token || "");
  const sub = body?.subscription;
  const endpoint = sub?.endpoint, p256dh = sub?.keys?.p256dh, auth = sub?.keys?.auth;
  if (!/^[a-f0-9]{36}$/.test(token) || typeof endpoint !== "string" || !endpoint.startsWith("https://")
      || typeof p256dh !== "string" || typeof auth !== "string" || endpoint.length > 1000) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const db = adminClient();
  const { data: card } = await db.from("cards").select("id").eq("public_token", token).maybeSingle();
  if (!card) return Response.json({ error: "not found" }, { status: 404 });
  const { error } = await db.from("push_subscriptions")
    .upsert({ card_id: card.id, endpoint, p256dh, auth }, { onConflict: "endpoint" });
  if (error) return Response.json({ error: "db" }, { status: 500 });
  return Response.json({ ok: true });
}
