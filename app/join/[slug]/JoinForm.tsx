"use client";

import { useActionState, useEffect } from "react";
import { useT } from "@/components/LangProvider";
import { joinProgram, type JoinState } from "./actions";

export function JoinForm({ slug }: { slug: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<JoinState, FormData>(joinProgram.bind(null, slug), {});
  useEffect(() => { if (state.url) window.location.replace(state.url); }, [state.url]);
  const busy = pending || Boolean(state.url);
  return (
    <form action={action}>
      <label htmlFor="first_name">{t("Prénom")}</label>
      <input id="first_name" name="first_name" autoComplete="given-name" required maxLength={60} />
      <label htmlFor="phone">{t("Téléphone (optionnel)")}</label>
      <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={20} />
      <button type="submit" disabled={busy}>{busy ? t("Création...") : t("Obtenir ma carte")}</button>
      {state.error && <div className="error" role="alert">{state.error}</div>}
    </form>
  );
}
