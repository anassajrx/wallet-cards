"use client";

import { useActionState } from "react";
import { joinProgram, type JoinState } from "./actions";

export function JoinForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinProgram.bind(null, slug), {});
  return (
    <form action={action} className="panel">
      <label htmlFor="first_name">Prénom</label>
      <input id="first_name" name="first_name" autoComplete="given-name" required maxLength={60} />
      <label htmlFor="phone">Téléphone (optionnel)</label>
      <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={20} />
      <button type="submit" disabled={pending}>{pending ? "Création..." : "Obtenir ma carte"}</button>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
