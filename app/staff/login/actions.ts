"use server";

import { getT } from "@/lib/lang";
import { redirect } from "next/navigation";
import { staffClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

function safeNext(next: string) {
  return next.startsWith("/staff") && !next.startsWith("//") ? next : "/staff";
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const { t } = await getT();
  const supabase = await staffClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") || "").trim(),
    password: String(form.get("password") || ""),
  });
  if (error) return { error: t("Email ou mot de passe incorrect.") };
  redirect(safeNext(String(form.get("next") || "/staff")));
}

export async function logout() {
  const supabase = await staffClient();
  await supabase.auth.signOut();
  redirect("/staff/login");
}
