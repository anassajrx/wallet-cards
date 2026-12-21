"use server";

import { getT } from "@/lib/lang";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyCardChange } from "@/lib/push";
import { staffClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: string };

function message(err: string) {
  if (err.includes("not allowed")) return "Cette carte n'appartient pas à votre commerce.";
  if (err.includes("reward not reached")) return "Récompense pas encore atteinte.";
  if (err.includes("card not found")) return "Carte introuvable.";
  return "Erreur, réessayez.";
}

export async function addToCard(token: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { t } = await getT();
  const amount = Math.floor(Number(form.get("amount") || 1));
  const supabase = await staffClient();
  const { error } = await supabase.rpc("add_to_card", { p_token: token, p_amount: amount });
  if (error) return { error: t(message(error.message)) };
  after(() => notifyCardChange(token, "add", amount)); // push sent after the response
  revalidatePath(`/staff/card/${token}`);
  return { ok: t("Ajouté : {n}", { n: amount }) };
}

export async function redeem(token: string, _prev: ActionState): Promise<ActionState> {
  const { t } = await getT();
  const supabase = await staffClient();
  const { error } = await supabase.rpc("redeem_reward", { p_token: token });
  if (error) return { error: t(message(error.message)) };
  after(() => notifyCardChange(token, "redeem"));
  revalidatePath(`/staff/card/${token}`);
  return { ok: t("Récompense offerte 🎉") };
}
