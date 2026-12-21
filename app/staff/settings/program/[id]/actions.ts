"use server";

import { getT } from "@/lib/lang";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/staff";
import { adminClient } from "@/lib/supabase/admin";

export type EditState = { ok?: string; error?: string };

const COLOR = /^#[0-9a-f]{6}$/i;
const CATEGORIES = ["cafe", "restaurant", "salon", "shop", "beauty", "gym", "other"];

// Owner edits the business identity and the card design / reward rules.
export async function saveCard(programId: string, _prev: EditState, form: FormData): Promise<EditState> {
  const { t } = await getT();
  const { memberships } = await requireStaff();
  const db = adminClient();
  const { data: prog } = await db.from("programs").select("business_id").eq("id", programId).maybeSingle();
  const owner = prog && memberships.some((m) => m.role === "owner" && (m.business as unknown as { id: string }).id === prog.business_id);
  if (!prog || !owner) return { error: t("Seul le propriétaire peut modifier la carte.") };

  const v = (k: string) => String(form.get(k) ?? "").trim();
  const bizName = v("business_name").slice(0, 60);
  const category = v("category");
  const logo = v("logo_url");
  const name = v("name").slice(0, 40);
  const kind = v("kind");
  const goal = Math.floor(Number(v("goal")));
  const reward = v("reward_text").slice(0, 80);
  const cardColor = v("card_color"), textColor = v("text_color");
  const icon = [...v("stamp_icon")].slice(0, 2).join("") || "★";
  const reminder = Math.floor(Number(v("reminder_days")));

  if (!bizName || !name || !reward) return { error: t("Nom du commerce, nom de la carte et récompense sont obligatoires.") };
  if (!CATEGORIES.includes(category)) return { error: t("Catégorie invalide.") };
  if (logo && !/^https:\/\/\S{4,400}$/.test(logo)) return { error: t("Le logo doit être un lien https.") };
  if (!["stamps", "points"].includes(kind)) return { error: t("Type invalide.") };
  if (!(goal >= 1 && goal <= (kind === "stamps" ? 20 : 100000))) return { error: t(kind === "stamps" ? "Entre 1 et 20 tampons." : "Objectif de points invalide.") };
  if (!COLOR.test(cardColor) || !COLOR.test(textColor)) return { error: t("Couleur invalide.") };
  if (!(reminder >= 0 && reminder <= 365)) return { error: t("Rappel entre 0 (désactivé) et 365 jours.") };

  const e1 = (await db.from("businesses").update({ name: bizName, category, logo_url: logo || null, brand_color: cardColor }).eq("id", prog.business_id)).error;
  const e2 = (await db.from("programs").update({
    name, kind, goal, reward_text: reward, card_color: cardColor, text_color: textColor, stamp_icon: icon, reminder_days: reminder,
  }).eq("id", programId)).error;
  if (e1 || e2) return { error: t("Erreur, réessayez.") };
  revalidatePath("/staff/settings");
  return { ok: t("Carte enregistrée ✓") };
}
