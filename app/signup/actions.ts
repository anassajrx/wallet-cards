"use server";

import { getT } from "@/lib/lang";
import { staffClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/env";

export type SignupState = { error?: string; sent?: string; session?: boolean };

// Business owner creates an account. Supabase emails a confirmation link → /auth/callback → /staff/onboarding.
export async function signup(_prev: SignupState, form: FormData): Promise<SignupState> {
  const { t } = await getT();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: t("Email invalide.") };
  if (password.length < 8) return { error: t("Mot de passe : 8 caractères minimum.") };
  const supabase = await staffClient();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { emailRedirectTo: `${appUrl()}/auth/callback?next=/staff/onboarding` },
  });
  if (error) return { error: t(error.message.includes("registered") ? "Ce compte existe déjà. Connectez-vous." : "Erreur, réessayez.") };
  if (data.session) return { sent: t("Compte créé."), session: true }; // email confirmation turned off
  return { sent: t("Nous avons envoyé un lien de confirmation à {email}. Ouvrez-le sur ce téléphone pour continuer.", { email }) };
}
