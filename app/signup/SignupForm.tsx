"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useT } from "@/components/LangProvider";
import { signup, type SignupState } from "./actions";

export function SignupForm() {
  const t = useT();
  const [state, action, pending] = useActionState<SignupState, FormData>(signup, {});
  if (state.sent) return (
    <div>
      <p className="ok">{state.sent}</p>
      {state.session && <Link className="btn" href="/staff/onboarding">{t("Continuer")}</Link>}
    </div>
  );
  return (
    <form action={action} >
      <label htmlFor="email">{t("Email")}</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="password">{t("Mot de passe (8 caractères minimum)")}</label>
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      <button type="submit" disabled={pending}>{pending ? t("Création...") : t("Créer mon compte")}</button>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
