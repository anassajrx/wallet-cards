"use client";

import { useActionState } from "react";
import { useT } from "@/components/LangProvider";
import { CATEGORY_LABELS } from "@/lib/categories";
import { createBusiness, type OnboardState } from "./actions";

export function OnboardForm() {
  const t = useT();
  const [state, action, pending] = useActionState<OnboardState, FormData>(createBusiness, {});
  return (
    <form action={action}>
      <label htmlFor="name">{t("Nom du commerce")}</label>
      <input id="name" name="name" maxLength={60} required placeholder={t("Café des Arts")} />
      <label htmlFor="category">{t("Type de commerce")}</label>
      <select id="category" name="category" defaultValue="cafe">
        {Object.entries(CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
      </select>
      <button type="submit" disabled={pending}>{pending ? t("Création...") : t("Créer mon commerce")}</button>
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
