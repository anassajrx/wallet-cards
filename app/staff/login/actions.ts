"use server";

import { getT } from "@/lib/lang";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isPlatformAdmin, VIEW_COOKIE } from "@/lib/staff";
import { staffClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

function safeNext(next: string) {
  return next.startsWith("/staff") && !next.startsWith("//") ? next : "/staff";
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const { t } = await getT();
  const supabase = await staffClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") || "").trim(),
    password: String(form.get("password") || ""),
  });
  if (error) return { error: t("Email ou mot de passe incorrect.") };
  const next = safeNext(String(form.get("next") || "/staff"));
  redirect(next === "/staff" && (await isPlatformAdmin(data.user.id)) ? "/staff/admin" : next);
}

export async function logout() {
  const supabase = await staffClient();
  await supabase.auth.signOut();
  (await cookies()).delete(VIEW_COOKIE);
  redirect("/staff/login");
}
