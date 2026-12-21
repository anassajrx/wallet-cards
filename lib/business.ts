import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { CATEGORY_DEFAULTS } from "@/lib/categories";
import type { T } from "@/lib/i18n";

function slugify(name: string) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "commerce";
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

// Creates a business with its first card and (if given) its owner. Returns its id, or null if anything failed.
export async function createBusinessRecord(name: string, category: string, ownerId: string | null, t: T) {
  const d = CATEGORY_DEFAULTS[category];
  const db = adminClient();
  const slug = slugify(name);
  const { data: biz, error } = await db.from("businesses")
    .insert({ name, slug, category, brand_color: d.color }).select("id").single();
  if (error || !biz) return null;
  const e1 = (await db.from("programs").insert({
    business_id: biz.id, slug, name: t("Carte fidélité"), kind: d.kind, goal: d.goal,
    reward_text: t(d.reward), card_color: d.color, text_color: "#ffffff", stamp_icon: d.icon,
  })).error;
  const e2 = ownerId ? (await db.from("staff").insert({ business_id: biz.id, user_id: ownerId, role: "owner" })).error : null;
  if (e1 || e2) {
    await db.from("businesses").delete().eq("id", biz.id);
    return null;
  }
  return biz.id as string;
}
