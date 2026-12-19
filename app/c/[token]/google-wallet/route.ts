import { adminClient } from "@/lib/supabase/admin";
import { objectIdFor, saveUrl } from "@/lib/googleWallet";
import { getCardByToken } from "../data";

// "Ajouter à Google Wallet": records the object id, then sends the customer to Google's save page.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) return new Response("Not found", { status: 404 });
  const url = saveUrl(card);
  if (!url) return new Response("Google Wallet n'est pas encore configuré.", { status: 503 });
  const issuer = process.env.GOOGLE_WALLET_ISSUER_ID!.trim();
  await adminClient().from("cards").update({ google_object_id: objectIdFor(issuer, card.id) }).eq("id", card.id);
  return Response.redirect(url, 302);
}
