"use client";

import { useActionState } from "react";
import { useT } from "@/components/LangProvider";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email">{t("Email")}</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">{t("Mot de passe")}</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={pending}>{pending ? t("Connexion...") : t("Se connecter")}</button>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
