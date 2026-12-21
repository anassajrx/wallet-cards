"use server";

import { after } from "next/server";
import { getT } from "@/lib/lang";
import { adminClient } from "@/lib/supabase/admin";
import { notifyCardChange } from "@/lib/push";

export type SelfStampResult = { ok?: string; error?: string };

const MESSAGES: Record<string, string> = {
  "mode off": "Ce commerce n'utilise pas le QR du comptoir. Montrez votre carte en caisse.",
  "bad code": "Ce QR code n'est pas celui de ce commerce.",
  expired: "QR code expiré. Scannez le nouveau code affiché.",
  used: "Ce QR code a déjà été utilisé. Scannez le nouveau code affiché.",
  cooldown: "Vous avez déjà reçu votre tampon récemment. À la prochaine visite !",
  "card not found": "Carte introuvable.",
};

// Customer scans a counter QR (live or sticker). No login: the card token identifies the card.
export async function selfStamp(cardToken: string, code: string): Promise<SelfStampResult> {
  const { t } = await getT();
  if (!/^[a-f0-9]{36}$/.test(cardToken) || !/^[a-f0-9]{32}$/.test(code)) return { error: t("QR code invalide.") };
  const { data: owner } = await adminClient().from("cards").select("program:programs(business:businesses(*))").eq("public_token", cardToken).maybeSingle();
  if ((owner?.program as unknown as { business: { suspended?: boolean } } | undefined)?.business.suspended) {
    return { error: t("Ce commerce n'est pas actif pour le moment.") };
  }
  const { data, error } = await adminClient().rpc("self_stamp", { p_card_token: cardToken, p_code: code });
  if (error) {
    const key = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    return { error: t(key ? MESSAGES[key] : "Erreur, réessayez.") };
  }
  const card = data as { id: string } | null;
  if (card) after(async () => {
    // Live codes can carry several points: read the amount just added.
    const { data: ev } = await adminClient().from("stamp_events").select("amount")
      .eq("card_id", card.id).eq("kind", "self").order("created_at", { ascending: false }).limit(1).maybeSingle();
    await notifyCardChange(cardToken, "add", ev?.amount ?? 1);
  });
  return { ok: t("C'est ajouté ! 🎉") };
}
