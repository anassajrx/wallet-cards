"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createBusinessRecord } from "@/lib/business";
import { CATEGORY_DEFAULTS } from "@/lib/categories";
import { getT } from "@/lib/lang";
import { isPlatformAdmin, requirePlatformAdmin, VIEW_COOKIE } from "@/lib/staff";
import type { adminClient } from "@/lib/supabase/admin";
import type { T } from "@/lib/i18n";

export type AdminState = { ok?: string; error?: string };
type Db = ReturnType<typeof adminClient>;

const EMAIL = /^\S+@\S+\.\S+$/;

async function findUserId(db: Db, email: string) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}

// New login (ready to use, no email sent), or the existing account with that email (its password is kept).
async function account(db: Db, email: string, password: string, t: T): Promise<{ id: string; created: boolean } | { error: string }> {
  if (!EMAIL.test(email)) return { error: t("Email invalide.") };
  const existing = await findUserId(db, email);
  if (existing) return { id: existing, created: false };
  if (password.length < 8) return { error: t("Mot de passe : 8 caractères minimum.") };
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  return error || !data.user ? { error: t("Erreur, réessayez.") } : { id: data.user.id, created: true };
}

const text = (form: FormData, k: string) => String(form.get(k) ?? "").trim();

export async function adminCreateBusiness(_prev: AdminState, form: FormData): Promise<AdminState> {
  const { db } = await requirePlatformAdmin();
  const { t } = await getT();
  const name = text(form, "name").slice(0, 60), category = text(form, "category"), email = text(form, "email").toLowerCase();
  if (!name) return { error: t("Indiquez le nom du commerce.") };
  if (!Object.hasOwn(CATEGORY_DEFAULTS, category)) return { error: t("Type invalide.") };
  let owner: string | null = null;
  if (email) {
    const a = await account(db, email, String(form.get("password") ?? ""), t);
    if ("error" in a) return a;
    owner = a.id;
  }
  const id = await createBusinessRecord(name, category, owner, t);
  if (!id) return { error: t("Erreur, réessayez.") };
  redirect(`/staff/admin/${id}`);
}

// Open the business's own space and act as its owner.
export async function openBusiness(id: string) {
  await requirePlatformAdmin();
  (await cookies()).set(VIEW_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 8 });
  redirect("/staff");
}

export async function closeBusiness() {
  (await cookies()).delete(VIEW_COOKIE);
  redirect("/staff/admin");
}

export async function setSuspended(id: string, suspended: boolean) {
  const { db } = await requirePlatformAdmin();
  await db.from("businesses").update({ suspended }).eq("id", id);
  revalidatePath(`/staff/admin/${id}`);
}

export async function addMember(businessId: string, _prev: AdminState, form: FormData): Promise<AdminState> {
  const { db } = await requirePlatformAdmin();
  const { t } = await getT();
  const role = text(form, "role") === "owner" ? "owner" : "staff";
  const a = await account(db, text(form, "email").toLowerCase(), String(form.get("password") ?? ""), t);
  if ("error" in a) return a;
  const { error } = await db.from("staff").upsert({ business_id: businessId, user_id: a.id, role }, { onConflict: "business_id,user_id" });
  if (error) return { error: t("Erreur, réessayez.") };
  revalidatePath(`/staff/admin/${businessId}`);
  return { ok: a.created ? t("Compte créé. Donnez-lui l'email et le mot de passe.") : t("Compte existant ajouté. Son mot de passe ne change pas.") };
}

export async function setMemberPassword(businessId: string, userId: string, _prev: AdminState, form: FormData): Promise<AdminState> {
  const { db, user } = await requirePlatformAdmin();
  const { t } = await getT();
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: t("Mot de passe : 8 caractères minimum.") };
  const { data: member } = await db.from("staff").select("user_id").eq("business_id", businessId).eq("user_id", userId).maybeSingle();
  // One super admin cannot take over another one's account.
  if (!member || (userId !== user.id && (await isPlatformAdmin(userId)))) return { error: t("Action non autorisée.") };
  const { error } = await db.auth.admin.updateUserById(userId, { password });
  return error ? { error: t("Erreur, réessayez.") } : { ok: t("Mot de passe changé ✓") };
}

export async function removeMember(businessId: string, userId: string) {
  const { db } = await requirePlatformAdmin();
  await db.from("staff").delete().eq("business_id", businessId).eq("user_id", userId);
  revalidatePath(`/staff/admin/${businessId}`);
}

// Permanent: the business, its cards, customers and history. The name must be typed to confirm.
export async function deleteBusiness(id: string, _prev: AdminState, form: FormData): Promise<AdminState> {
  const { db } = await requirePlatformAdmin();
  const { t } = await getT();
  const { data: biz } = await db.from("businesses").select("name, programs(id)").eq("id", id).maybeSingle();
  if (!biz) return { error: t("Commerce introuvable.") };
  if (text(form, "confirm") !== biz.name.trim()) return { error: t("Le nom ne correspond pas.") };
  const programs = (biz.programs as { id: string }[]).map((p) => p.id);
  // Customers are not linked to the business directly: remove them first (their cards follow).
  while (programs.length) {
    const { data: cards } = await db.from("cards").select("customer_id").in("program_id", programs).limit(100);
    if (!cards?.length) break;
    const { error } = await db.from("customers").delete().in("id", cards.map((c) => c.customer_id));
    if (error) return { error: t("Erreur, réessayez.") };
  }
  const { error } = await db.from("businesses").delete().eq("id", id);
  if (error) return { error: t("Erreur, réessayez.") };
  const jar = await cookies();
  if (jar.get(VIEW_COOKIE)?.value === id) jar.delete(VIEW_COOKIE);
  redirect("/staff/admin");
}
