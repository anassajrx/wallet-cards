"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup, type SignupState } from "./actions";

export function SignupForm() {
  const [state, action, pending] = useActionState<SignupState, FormData>(signup, {});
  if (state.sent) return (
    <div className="panel">
      <p className="ok">{state.sent}</p>
      {state.session && <Link className="btn" href="/staff/onboarding">Continuer</Link>}
    </div>
  );
  return (
    <form action={action} className="panel">
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="password">Mot de passe (8 caractères minimum)</label>
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      <button type="submit" disabled={pending}>{pending ? "Création..." : "Créer mon compte"}</button>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
