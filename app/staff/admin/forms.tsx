"use client";

import { useActionState } from "react";
import { useT } from "@/components/LangProvider";
import { CATEGORY_LABELS } from "@/lib/categories";
import { addMember, adminCreateBusiness, deleteBusiness, setMemberPassword, type AdminState } from "./actions";

function Result({ state }: { state: AdminState }) {
  return (
    <div aria-live="polite">
      {state.ok && <div className="ok">{state.ok}</div>}
      {state.error && <div className="error">{state.error}</div>}
    </div>
  );
}

export function NewBusinessForm() {
  const t = useT();
  const [state, action, pending] = useActionState<AdminState, FormData>(adminCreateBusiness, {});
  return (
    <form action={action}>
      <label htmlFor="name">{t("Nom du commerce")}</label>
      <input dir="auto" id="name" name="name" maxLength={60} required placeholder={t("Café des Arts")} />
      <label htmlFor="category">{t("Type de commerce")}</label>
      <select id="category" name="category" defaultValue="cafe">
        {Object.entries(CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
      </select>
      <h2>{t("Compte du propriétaire (optionnel)")}</h2>
      <label htmlFor="email">{t("Email")}</label>
      <input id="email" name="email" type="email" autoComplete="off" />
      <label htmlFor="password">{t("Mot de passe (8 caractères minimum)")}</label>
      <input id="password" name="password" type="text" autoComplete="off" dir="ltr" minLength={8} />
      <p className="muted">{t("Si ce compte existe déjà, son mot de passe ne change pas.")}</p>
      <button type="submit" disabled={pending}>{pending ? t("Création...") : t("Créer le commerce")}</button>
      <Result state={state} />
    </form>
  );
}

export function AddMemberForm({ businessId }: { businessId: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<AdminState, FormData>(addMember.bind(null, businessId), {});
  return (
    <details className="panel">
      <summary>{t("Ajouter un compte")}</summary>
      <form action={action}>
        <label htmlFor="email">{t("Email")}</label>
        <input id="email" name="email" type="email" autoComplete="off" required />
        <label htmlFor="password">{t("Mot de passe (8 caractères minimum)")}</label>
        <input id="password" name="password" type="text" autoComplete="off" dir="ltr" minLength={8} />
        <label htmlFor="role">{t("Rôle")}</label>
        <select id="role" name="role" defaultValue="staff">
          <option value="staff">{t("Employé : scan et messages")}</option>
          <option value="owner">{t("Propriétaire : tout modifier")}</option>
        </select>
        <button type="submit" disabled={pending}>{t("Ajouter")}</button>
        <Result state={state} />
      </form>
    </details>
  );
}

export function PasswordForm({ businessId, userId }: { businessId: string; userId: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<AdminState, FormData>(setMemberPassword.bind(null, businessId, userId), {});
  return (
    <form action={action}>
      <label htmlFor={`pw-${userId}`}>{t("Nouveau mot de passe")}</label>
      <input id={`pw-${userId}`} name="password" type="text" autoComplete="off" dir="ltr" minLength={8} required />
      <button className="secondary" type="submit" disabled={pending}>{t("Changer le mot de passe")}</button>
      <Result state={state} />
    </form>
  );
}

export function DeleteForm({ businessId, name }: { businessId: string; name: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<AdminState, FormData>(deleteBusiness.bind(null, businessId), {});
  return (
    <details className="panel">
      <summary>{t("Supprimer ce commerce")}</summary>
      <form action={action}>
        <p>{t("Toutes les cartes, tous les clients et l'historique seront effacés définitivement. Pour bloquer l'accès sans rien perdre, utilisez « Suspendre ».")}</p>
        <label htmlFor="confirm">{t("Écrivez {name} pour confirmer", { name })}</label>
        <input dir="auto" id="confirm" name="confirm" autoComplete="off" required />
        <button className="accent" type="submit" disabled={pending}>{t("Supprimer définitivement")}</button>
        <Result state={state} />
      </form>
    </details>
  );
}
