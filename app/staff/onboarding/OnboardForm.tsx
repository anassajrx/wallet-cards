"use client";

import { useActionState } from "react";
import { CATEGORY_LABELS } from "@/lib/categories";
import { createBusiness, type OnboardState } from "./actions";

export function OnboardForm() {
  const [state, action, pending] = useActionState<OnboardState, FormData>(createBusiness, {});
  return (
    <form action={action} className="panel">
      <label htmlFor="name">Nom du commerce</label>
      <input id="name" name="name" maxLength={60} required placeholder="Café des Arts" />
      <label htmlFor="category">Type de commerce</label>
      <select id="category" name="category" defaultValue="cafe" style={{ width: "100%", padding: 12, fontSize: 16, borderRadius: 10 }}>
        {Object.entries(CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <button type="submit" disabled={pending}>{pending ? "Création..." : "Créer mon commerce"}</button>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
