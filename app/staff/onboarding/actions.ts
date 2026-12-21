"use server";

import { redirect } from "next/navigation";
import { createBusinessRecord } from "@/lib/business";
import { CATEGORY_DEFAULTS } from "@/lib/categories";
import { getT } from "@/lib/lang";
import { requireStaff } from "@/lib/staff";

export type OnboardState = { error?: string };

// Creates the business, its first card and makes the user its owner. One business per account for now.
export async function createBusiness(_prev: OnboardState, form: FormData): Promise<OnboardState> {
  const { t } = await getT();
  const { user, memberships } = await requireStaff("/staff/onboarding");
  if (memberships.some((m) => m.role === "owner")) redirect("/staff");
  const name = String(form.get("name") || "").trim().slice(0, 60);
  const category = String(form.get("category") || "other");
  if (!name) return { error: t("Indiquez le nom du commerce.") };
  if (!Object.hasOwn(CATEGORY_DEFAULTS, category)) return { error: t("Type invalide.") };
  if (!(await createBusinessRecord(name, category, user.id, t))) return { error: t("Erreur, réessayez.") };
  redirect("/staff/settings");
}
