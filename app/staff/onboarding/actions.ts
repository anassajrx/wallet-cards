"use server";

import { getT } from "@/lib/lang";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/staff";
import { adminClient } from "@/lib/supabase/admin";
import { CATEGORY_DEFAULTS } from "@/lib/categories";

export type OnboardState = { error?: string };

function slugify(name: string) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "commerce";
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

// Creates the business, its first card and makes the user its owner. One business per account for now.
export async function createBusiness(_prev: OnboardState, form: FormData): Promise<OnboardState> {
  const { t } = await getT();
  const { user, memberships } = await requireStaff("/staff/onboarding");
  if (memberships.some((m) => m.role === "owner")) redirect("/staff");
  const name = String(form.get("name") || "").trim().slice(0, 60);
  const category = String(form.get("category") || "other");
  const d = CATEGORY_DEFAULTS[category];
  if (!name) return { error: t("Indiquez le nom du commerce.") };
  if (!d) return { error: t("Type invalide.") };

  const db = adminClient();
  const slug = slugify(name);
  const { data: biz, error: e1 } = await db.from("businesses")
    .insert({ name, slug, category, brand_color: d.color }).select("id").single();
  if (e1 || !biz) return { error: t("Erreur, réessayez.") };
  const { error: e2 } = await db.from("programs").insert({
    business_id: biz.id, slug, name: t("Carte fidélité"), kind: d.kind, goal: d.goal,
    reward_text: t(d.reward), card_color: d.color, text_color: "#ffffff", stamp_icon: d.icon,
  });
  const { error: e3 } = await db.from("staff").insert({ business_id: biz.id, user_id: user.id, role: "owner" });
  if (e2 || e3) {
    await db.from("businesses").delete().eq("id", biz.id);
    return { error: t("Erreur, réessayez.") };
  }
  redirect("/staff/settings");
}
