"use server";

import { cookies } from "next/headers";
import { getT } from "@/lib/lang";
import { adminClient } from "@/lib/supabase/admin";

export type JoinState = { error?: string; url?: string };

export async function joinProgram(slug: string, _prev: JoinState, form: FormData): Promise<JoinState> {
  const { lang, t } = await getT();
  const firstName = String(form.get("first_name") || "").trim().slice(0, 60);
  const phone = String(form.get("phone") || "").replace(/[^\d+]/g, "").slice(0, 20) || null;
  if (!firstName) return { error: t("Indiquez votre prénom.") };

  const db = adminClient();
  const { data: program } = await db.from("programs").select("id, active, business:businesses(*)").eq("slug", slug).maybeSingle();
  if (!program || !program.active || (program.business as unknown as { suspended?: boolean }).suspended) return { error: t("Ce programme n'existe pas.") };

  const { data: customer, error: e1 } = await db
    .from("customers").insert({ first_name: firstName, phone }).select("id").single();
  if (e1 || !customer) return { error: t("Erreur, réessayez.") };

  const { data: card, error: e2 } = await db
    .from("cards").insert({ program_id: program.id, customer_id: customer.id }).select("public_token").single();
  if (e2 || !card) return { error: t("Erreur, réessayez.") };

  // Language for push messages (ignored until migration 0003 is run).
  await db.from("cards").update({ lang }).eq("public_token", card.public_token);

  // Remember the card on this device so scanning the join QR again opens the same card.
  (await cookies()).set(`card_${slug}`, card.public_token, {
    httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 365 * 2, path: "/",
  });
  // The form does a full page load: phones read the card's install manifest on load.
  return { url: `/c/${card.public_token}` };
}
